<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-staff-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${staffPage eq 'settings' ? 'Settings' : 'My Profile'} — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %></head>
<body class="staff-page ${staffRole eq 'ADMIN' ? 'admin-page' : ''}"><div class="app-shell">
<c:choose><c:when test="${staffRole eq 'ADMIN'}"><%@ include file="/WEB-INF/views/admin/AdminSidebar.jspf" %></c:when><c:otherwise><%@ include file="/WEB-INF/views/artist/ArtistSidebar.jspf" %></c:otherwise></c:choose>
<main class="main-content studio"><div class="studio-top"><div><span class="eyebrow">MELODY · <c:out value="${staffRole}"/></span>
<c:choose><c:when test="${staffPage eq 'settings'}"><h1>Your <em>Settings</em></h1><p>Appearance preferences are saved in this browser and shared across Melody.</p></c:when><c:otherwise><h1>My <em>Profile</em></h1><p>Manage your personal account.</p></c:otherwise></c:choose></div><a class="btn btn-light" href="${pageContext.request.contextPath}${staffBase}${staffRole eq 'ADMIN' ? '/catalog-management' : '/my-releases'}">Back to dashboard</a></div>
<c:choose><c:when test="${staffPage eq 'settings'}">
<form class="settings-form" data-staff-settings>
  <section class="account-panel settings-panel" aria-labelledby="appearance-heading">
    <div class="settings-section-head"><div class="settings-icon" aria-hidden="true">◐</div><div><h2 id="appearance-heading">Appearance</h2><p>Choose how Melody looks in your workspace.</p></div></div>
    <fieldset class="theme-fieldset"><legend>Color theme</legend>
      <div class="theme-options">
        <label class="theme-option"><input type="radio" name="theme" value="dark" checked><span class="theme-preview preview-dark" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">Dark <span aria-hidden="true" class="theme-dot"></span></span><small>Melody's classic look</small></label>
        <label class="theme-option"><input type="radio" name="theme" value="light"><span class="theme-preview preview-light" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">Light <span aria-hidden="true" class="theme-dot"></span></span><small>Bright and easy to read</small></label>
        <label class="theme-option"><input type="radio" name="theme" value="system"><span class="theme-preview preview-system" aria-hidden="true"><span class="preview-sidebar"></span><span class="preview-content"><i></i><span><i></i><i></i><i></i></span></span></span><span class="theme-label">System <span aria-hidden="true" class="theme-dot"></span></span><small>Match your device</small></label>
      </div>
    </fieldset>
    <label class="settings-switch"><span><b>Compact layout</b><small>Fit more tracks and controls on your screen.</small></span><input type="checkbox" name="compact" role="switch"><span class="switch-visual" aria-hidden="true"></span></label>
    <label class="settings-switch"><span><b>Reduce motion</b><small>Turn off decorative animations and transitions.</small></span><input type="checkbox" name="reduceMotion" role="switch"><span class="switch-visual" aria-hidden="true"></span></label>
  </section>
  <div class="settings-actions"><p role="status" aria-live="polite">Changes apply when you save.</p><div><button type="button" class="btn settings-reset" data-settings-reset>Restore defaults</button><button type="submit" class="btn btn-primary">Save changes</button></div></div>
</form>
</c:when><c:otherwise>
<c:if test="${param.updated eq '1'}"><p class="studio-notice" role="status">Profile updated.</p></c:if>
<c:if test="${not empty error}"><p class="studio-notice" role="alert"><c:out value="${error}"/></p></c:if>
<form class="account-panel" style="max-width:600px" method="post" action="${pageContext.request.contextPath}${staffBase}/profile">
<input type="hidden" name="csrf" value="<c:out value='${staffCsrf}'/>">
<h2>Account details</h2><label>Display name<input name="username" maxlength="80" minlength="2" required value="<c:out value='${staffUser.username}'/>" autocomplete="name"></label>
<label>Email<input value="<c:out value='${staffUser.email}'/>" readonly></label><p>Account role · <c:out value="${staffRole}"/></p>
<h2>Change password</h2><p>Leave all password fields blank to keep your current password.</p>
<label>Current password<input type="password" name="currentPassword" maxlength="128" autocomplete="current-password"></label>
<label>New password<input type="password" name="newPassword" minlength="6" maxlength="128" autocomplete="new-password"></label>
<label>Confirm new password<input type="password" name="confirmPassword" minlength="6" maxlength="128" autocomplete="new-password"></label>
<button class="btn btn-primary" type="submit">Save changes</button></form>
</c:otherwise></c:choose>
</main></div></body></html>