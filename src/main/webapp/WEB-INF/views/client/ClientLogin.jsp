<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Welcome back — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %><style>.portal-card{border-top:3px solid #c4a8ff;}.portal-card .studio-form{grid-template-columns:1fr;}.portal-card .studio-form button{width:100%}.portal-card .portal-link{color:#d7baff;font-size:13px;display:block;margin-top:18px}.portal-card .eyebrow{display:block;margin-top:16px}</style></head><body class="auth-page">
<a class="auth-brand" href="${pageContext.request.contextPath}/user"><span class="brand-icon" aria-hidden="true"></span><span class="brand-name">melody<span class="brand-dot">.</span></span></a>
<main class="auth-card portal-card"><div class="auth-symbol">♫</div><span class="eyebrow">MELODY · LISTENER</span><h1>Welcome back</h1><p>Your music, your moment.</p><c:if test="${not empty error}"><p class="studio-notice" role="alert"><c:out value="${error}"/></p></c:if><c:if test="${accountLocked}"><div class="account-suspended" role="alert"><strong>Account suspended</strong><p>Your account has been suspended by an administrator.</p><div class="account-suspended-reason"><b>Reason</b><p><c:out value="${lockReason}"/></p></div><small><c:choose><c:when test="${not empty supportEmail}">Contact support: <a href="mailto:<c:out value='${supportEmail}'/>"><c:out value="${supportEmail}"/></a>.</c:when><c:otherwise>Contact the project administrator directly. Include your account email and the suspension reason.</c:otherwise></c:choose></small></div></c:if>
<form action="${pageContext.request.contextPath}/user/login" method="post" class="studio-form">

<label>Username or email<input name="email" type="text" maxlength="160" required autocomplete="username"></label>
<label>Password<input type="password" name="password" maxlength="128" required autocomplete="current-password"></label>
<button class="btn btn-primary" type="submit">Log in to Listener →</button></form>
<a class="portal-link" href="${pageContext.request.contextPath}/user/register">New here? Create an account</a>
<a class="portal-link" href="${pageContext.request.contextPath}/user">Back to music</a>
</main></body></html>