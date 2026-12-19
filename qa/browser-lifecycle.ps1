param(
    [string]$Browser = (Join-Path $env:USERPROFILE '.cache\puppeteer\chrome-headless-shell\win64-131.0.6778.204\chrome-headless-shell-win64\chrome-headless-shell.exe'),
    [switch]$FaultCheck
)
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$Browser = (Resolve-Path -LiteralPath $Browser).Path
if ([IO.Path]::GetFileName($Browser) -ne 'chrome-headless-shell.exe') { throw 'Provide an isolated Chromium headless-shell binary.' }
$run = Join-Path $project ('target\e2e-20261213\lifecycle-' + [Guid]::NewGuid().ToString('N').Substring(0,10))
$profile = Join-Path $run 'profile'
$null = New-Item -ItemType Directory -Path $profile
$browserLog = Join-Path $run 'chromium.log'
$node = (Get-Command node.exe -CommandType Application).Source

# Add the suspended browser to an owned kill-on-close job, then allow it to run.
# The job covers descendants and closes even if the PowerShell host exits unexpectedly.
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Text;

public sealed class MelodyBrowserJob : IDisposable {
  [StructLayout(LayoutKind.Sequential)]
  struct Startup {
    public int size;
    public IntPtr reserved, desktop, title;
    public int x, y, width, height, columns, rows, fill, flags;
    public short show, reservedSize;
    public IntPtr reservedBytes, stdin, stdout, stderr;
  }
  [StructLayout(LayoutKind.Sequential)]
  struct Child { public IntPtr process, thread; public int pid, tid; }
  [StructLayout(LayoutKind.Sequential)]
  struct Accounting {
    public long userTime, kernelTime, periodUser, periodKernel;
    public uint pageFaults, totalProcesses, activeProcesses, terminatedProcesses;
  }
  [DllImport("kernel32", SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
  [DllImport("kernel32", SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job, int type, IntPtr data, int length);
  [DllImport("kernel32", SetLastError=true)] static extern bool QueryInformationJobObject(IntPtr job, int type, out Accounting data, int length, IntPtr written);
  [DllImport("kernel32", CharSet=CharSet.Unicode, SetLastError=true)] static extern bool CreateProcess(string exe, StringBuilder args, IntPtr pa, IntPtr ta, bool inherit, uint flags, IntPtr env, string cwd, ref Startup startup, out Child child);
  [DllImport("kernel32", SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  [DllImport("kernel32", SetLastError=true)] static extern uint ResumeThread(IntPtr thread);
  [DllImport("kernel32", SetLastError=true)] static extern uint WaitForSingleObject(IntPtr handle, uint ms);
  [DllImport("kernel32", SetLastError=true)] static extern bool GetExitCodeProcess(IntPtr process, out uint code);
  [DllImport("kernel32", SetLastError=true)] static extern bool TerminateProcess(IntPtr process, uint code);
  [DllImport("kernel32", SetLastError=true)] static extern bool TerminateJobObject(IntPtr job, uint code);
  [DllImport("kernel32")] static extern bool CloseHandle(IntPtr handle);

  IntPtr job, process;
  public int Pid { get; private set; }
  static void Require(bool ok) { if (!ok) throw new Win32Exception(Marshal.GetLastWin32Error()); }
  public MelodyBrowserJob(string executable, string arguments, string cwd) {
    if (IntPtr.Size != 8) throw new PlatformNotSupportedException("This runner uses the Windows x64 job structure.");
    job = CreateJobObject(IntPtr.Zero, null);
    Require(job != IntPtr.Zero);
    Child child = new Child();
    try {
      // JOBOBJECT_EXTENDED_LIMIT_INFORMATION on x64: 144 bytes; LimitFlags at offset 16.
      IntPtr limits = Marshal.AllocHGlobal(144);
      try {
        Marshal.Copy(new byte[144], 0, limits, 144);
        Marshal.WriteInt32(limits, 16, 0x2000);
        Require(SetInformationJobObject(job, 9, limits, 144));
      } finally { Marshal.FreeHGlobal(limits); }
      var startup = new Startup { size = Marshal.SizeOf(typeof(Startup)) };
      Require(CreateProcess(executable, new StringBuilder("\"" + executable + "\" " + arguments),
        IntPtr.Zero, IntPtr.Zero, false, 0x08000004, IntPtr.Zero, cwd, ref startup, out child));
      process = child.process;
      Pid = child.pid;
      Require(AssignProcessToJobObject(job, process));
      Require(ResumeThread(child.thread) != uint.MaxValue);
    } catch {
      if (process != IntPtr.Zero) TerminateProcess(process, 1);
      Dispose();
      throw;
    } finally {
      if (child.thread != IntPtr.Zero) CloseHandle(child.thread);
    }
  }
  public bool Wait(int milliseconds) {
    uint result = WaitForSingleObject(process, (uint)milliseconds);
    Require(result == 0 || result == 258);
    return result == 0;
  }
  public uint ExitCode() { uint code; Require(GetExitCodeProcess(process, out code)); return code; }
  public uint ActiveProcesses() {
    Accounting data;
    Require(QueryInformationJobObject(job, 1, out data, Marshal.SizeOf(typeof(Accounting)), IntPtr.Zero));
    return data.activeProcesses;
  }
  public void Reap() { Require(TerminateJobObject(job, 1)); }
  public void Dispose() {
    if (job != IntPtr.Zero) { CloseHandle(job); job = IntPtr.Zero; }
    if (process != IntPtr.Zero) { CloseHandle(process); process = IntPtr.Zero; }
  }
}
'@

$options = @(
    "--user-data-dir=`"$profile`"", '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
    '--single-process', '--in-process-gpu', '--disable-gpu', '--disable-background-networking',
    '--disable-extensions',
    "--log-file=`"$browserLog`"", '--enable-logging', '--no-first-run', 'about:blank'
) -join ' '
$seenBefore = @(Get-Process WerFault,WerFaultSecure -ErrorAction SilentlyContinue | ForEach-Object Id)
$driverExit = $null
$browserExit = $null
$forced = $false
$remaining = $null
$job = $null
Push-Location -LiteralPath $project
try {
    $job = [MelodyBrowserJob]::new($Browser, $options, $project)
    $browserPid = $job.Pid
    $argsForNode = @((Join-Path $PSScriptRoot 'browser-lifecycle-smoke.cjs'), $profile)
    if ($FaultCheck) { $argsForNode += '--fault-check' }
    & $node @argsForNode
    $driverExit = $LASTEXITCODE
} finally {
    try {
        if ($job) {
            $natural = $job.Wait(6000)
            if ($natural) {
                $browserExit = '0x{0:X8}' -f $job.ExitCode()
                for ($i=0; $i -lt 10 -and $job.ActiveProcesses() -ne 0; $i++) { Start-Sleep -Milliseconds 100 }
            }
            if (!$natural -or $job.ActiveProcesses() -ne 0) {
                $forced = $true
                $job.Reap()
                $null = $job.Wait(2000)
                for ($i=0; $i -lt 10 -and $job.ActiveProcesses() -ne 0; $i++) { Start-Sleep -Milliseconds 100 }
                if ($null -eq $browserExit) { $browserExit = '0x{0:X8}' -f $job.ExitCode() }
            }
            $remaining = $job.ActiveProcesses()
        }
    } finally {
        if ($job) { $job.Dispose() }
        Pop-Location
    }
    $newWer = @(Get-Process WerFault,WerFaultSecure -ErrorAction SilentlyContinue | Where-Object { $seenBefore -notcontains $_.Id })
    [ordered]@{phase='owned-process-exit'; pid=$browserPid; run=$run; driverExit=$driverExit; browserExit=$browserExit;
        forcedCleanup=$forced; activeJobProcesses=$remaining; newWerProcessesObserved=$newWer.Count} | ConvertTo-Json -Compress
}
$expected = if ($FaultCheck) { 17 } else { 0 }
if ($driverExit -ne $expected -or $browserExit -ne '0x00000000' -or $forced -or $remaining -ne 0 -or $newWer.Count) { exit 1 }
