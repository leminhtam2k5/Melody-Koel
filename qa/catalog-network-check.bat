@echo off
setlocal
cd /d "%~dp0.."
> catalog-network-check.log echo Catalog network probe %DATE% %TIME%
curl.exe -LsS --max-time 15 --range 0-2047 -o NUL -w "Incompetech MP3 status: %%{http_code} bytes: %%{size_download}\n" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3" >> catalog-network-check.log 2>&1
curl.exe -LsS --max-time 15 -o NUL -w "FMA album status: %%{http_code} bytes: %%{size_download}\n" "https://freemusicarchive.org/music/Josh_Woodward/The_Beautiful_Machine" >> catalog-network-check.log 2>&1
curl.exe -LsS --max-time 15 -o NUL -w "Scott Buckley page status: %%{http_code} bytes: %%{size_download}\n" "https://www.scottbuckley.com.au/library/" >> catalog-network-check.log 2>&1
>> catalog-network-check.log echo Finished
