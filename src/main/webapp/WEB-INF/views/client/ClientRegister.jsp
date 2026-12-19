<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Register — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %><style>.portal-card{border-top:3px solid #c4a8ff;}.portal-card .studio-form{grid-template-columns:1fr;}.portal-card .studio-form button{width:100%}.portal-card .portal-link{color:#d7baff;font-size:13px;display:block;margin-top:18px}.portal-card .eyebrow{display:block;margin-top:16px}</style></head><body class="auth-page">
<a class="auth-brand" href="${pageContext.request.contextPath}/user"><span class="brand-icon" aria-hidden="true"></span><span class="brand-name">melody<span class="brand-dot">.</span></span></a>
<main class="auth-card portal-card"><div class="auth-symbol">♫</div><span class="eyebrow">MELODY · LISTENER</span><h1>Create your listener account</h1><p>Your music, your moment.</p><c:if test="${not empty error}"><p class="studio-notice" role="alert"><c:out value="${error}"/></p></c:if>
<form action="${pageContext.request.contextPath}/user/register" method="post" class="studio-form">
<label>Name<input name="username" maxlength="80" minlength="2" required autocomplete="name"></label>
<label>Email<input name="email" type="email" maxlength="160" required autocomplete="email"></label>
<label>Password<input type="password" name="password" minlength="6" maxlength="128" required autocomplete="new-password"></label>
<button class="btn btn-primary" type="submit">Create account →</button></form>
<a class="portal-link" href="${pageContext.request.contextPath}/user/login">Already registered? Log in</a>
<a class="portal-link" href="${pageContext.request.contextPath}/user">Back to music</a>
</main></body></html>