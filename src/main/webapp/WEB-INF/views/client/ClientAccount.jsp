<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>My Account — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %></head>
<body><div class="app-shell"><%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %><main class="main-content">
<header class="topbar"><div class="history-buttons"><a href="${pageContext.request.contextPath}/home" aria-label="Home">‹</a></div><div class="top-actions"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></div></header>
<section class="section page-section"><span class="eyebrow">YOUR PERSONAL SPACE</span>
<c:choose>
<c:when test="${accountPage eq 'profile'}">
<h1 class="page-title">My <em>Profile</em></h1>
<c:if test="${param.updated eq '1'}"><p class="account-feedback" role="status">Profile updated.</p></c:if>
<c:if test="${not empty error}"><p class="account-feedback" role="alert"><c:out value="${error}"/></p></c:if>
<form class="account-panel" style="max-width:600px" method="post" action="${pageContext.request.contextPath}/profile">
<input type="hidden" name="csrf" value="<c:out value='${profileCsrf}'/>">
<h2>Account details</h2>
<label>Display name<input name="username" maxlength="80" minlength="2" required value="<c:out value='${sessionScope.authUSER.username}'/>" autocomplete="name"></label>
<label>Email<input value="<c:out value='${sessionScope.authUSER.email}'/>" readonly></label>
<p>Listener account · USER</p>
<h2>Change password</h2><p>Leave all password fields blank to keep your current password.</p>
<label>Current password<input type="password" name="currentPassword" maxlength="128" autocomplete="current-password"></label>
<label>New password<input type="password" name="newPassword" minlength="6" maxlength="128" autocomplete="new-password"></label>
<label>Confirm new password<input type="password" name="confirmPassword" minlength="6" maxlength="128" autocomplete="new-password"></label>
<button type="submit" class="btn btn-primary">Save changes</button></form>
</c:when>
<c:when test="${accountPage eq 'stats'}">
<h1 class="page-title">Listening <em>Statistics</em></h1>
<div class="account-grid">
<div class="account-panel"><h2>Tracks listened to</h2><strong class="account-metric"><c:out value="${stats.tracks}"/></strong><p>Unique published tracks in your listening history.</p></div>
<div class="account-panel"><h2>Liked songs</h2><strong class="account-metric"><c:out value="${stats.favorites}"/></strong><p>Published songs in your favorites.</p></div>
<div class="account-panel"><h2>Playlists</h2><strong class="account-metric"><c:out value="${stats.playlists}"/></strong><p>Your personal collections.</p></div>
<div class="account-panel"><h2>Top artist by tracks</h2><strong class="account-metric"><c:out value="${stats.topArtist}"/></strong><p>Artist with the most distinct tracks in your history.</p></div>
<div class="account-panel"><h2>Last played</h2><strong class="account-metric"><c:out value="${stats.recentTrack}"/></strong><p>Your most recently recorded track.</p></div>
</div><p class="account-note">History records the latest listen for each track, not the total number of repeat plays.</p>
<a class="btn btn-light" href="${pageContext.request.contextPath}/library/history">View recently played</a>
</c:when>
<c:otherwise>
<div class="settings-header"><h1 class="page-title">Your <em>Settings</em></h1><p class="page-subtitle">Make Melody feel like yours. Preferences are saved on this browser.</p></div>
<form class="settings-form" data-client-settings>
  <section class="account-panel settings-panel" aria-labelledby="appearance-heading">
    <div class="settings-section-head"><div class="settings-icon" aria-hidden="true">◐</div><div><h2 id="appearance-heading">Appearance</h2><p>Choose how Melody looks while you listen.</p></div></div>
    <fieldset class="theme-fieldset"><legend>Color theme</legend>
      <div class="theme-options">
        <label class="theme-option"><input type="radio" name="theme" value="dark" checked><span class="theme-preview preview-dark" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">Dark <span aria-hidden="true" class="theme-dot"></span></span><small>Melody's classic look</small></label>
        <label class="theme-option"><input type="radio" name="theme" value="light"><span class="theme-preview preview-light" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">Light <span aria-hidden="true" class="theme-dot"></span></span><small>Bright and easy to read</small></label>
        <label class="theme-option"><input type="radio" name="theme" value="system"><span class="theme-preview preview-system" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">System <span aria-hidden="true" class="theme-dot"></span></span><small>Match your device</small></label>
      </div>
    </fieldset>
    <label class="settings-switch"><span><b>Compact music cards</b><small>Fit more songs on your screen.</small></span><input type="checkbox" name="compact" role="switch"><span class="switch-visual" aria-hidden="true"></span></label>
    <label class="settings-switch"><span><b>Reduce motion</b><small>Turn off decorative animations and transitions.</small></span><input type="checkbox" name="reduceMotion" role="switch"><span class="switch-visual" aria-hidden="true"></span></label>
  </section>
  <section class="account-panel settings-panel" aria-labelledby="playback-heading">
    <div class="settings-section-head"><div class="settings-icon" aria-hidden="true">♫</div><div><h2 id="playback-heading">Playback</h2><p>Control your listening experience.</p></div></div>
    <label class="settings-volume"><span><b>Playback volume</b><output for="settings-volume">75%</output></span><input id="settings-volume" type="range" name="volume" min="0" max="100" value="75"><span class="volume-labels"><small>Silent</small><small>Maximum</small></span></label>
    <label class="settings-switch"><span><b>Auto-play next track</b><small>Continue to the next track in the queue automatically.</small></span><input type="checkbox" name="advance" role="switch" checked><span class="switch-visual" aria-hidden="true"></span></label>
  </section>
  <div class="settings-actions"><p role="status" aria-live="polite">Changes apply when you save.</p><div><button type="button" class="btn settings-reset" data-settings-reset>Restore defaults</button><button type="submit" class="btn btn-primary">Save changes</button></div></div>
</form>
</c:otherwise>
</c:choose></section><footer class="site-footer">© 2026 MELODY <span>MADE FOR MUSIC LOVERS</span></footer>
</main></div><%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %></body></html>
