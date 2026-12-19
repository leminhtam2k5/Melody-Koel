<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Register — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %><style>.portal-card{border-top:3px solid #e9a9cc;}.portal-card .studio-form{grid-template-columns:1fr;}.portal-card .studio-form button{width:100%}.portal-card .portal-link{color:#d7baff;font-size:13px;display:block;margin-top:18px}.portal-card .eyebrow{display:block;margin-top:16px}</style></head><body class="auth-page">
<a class="auth-brand" href="${pageContext.request.contextPath}/artist/my-releases"><span class="brand-icon" aria-hidden="true"></span><span class="brand-name">melody<span class="brand-dot">.</span></span></a>
<main class="auth-card portal-card"><div class="auth-symbol">♪</div><span class="eyebrow">MELODY · ARTIST</span><h1>Create your artist account</h1><p>Upload, manage and release your music.</p><c:if test="${not empty error}"><p class="studio-notice" role="alert"><c:out value="${error}"/></p></c:if>
<form action="${pageContext.request.contextPath}/artist/register" method="post" class="studio-form">
<label>Name<input name="username" maxlength="80" minlength="2" required autocomplete="name"></label>
<label>Email<input name="email" type="email" maxlength="160" required autocomplete="email"></label>
<label>Password<input type="password" name="password" minlength="6" maxlength="128" required autocomplete="new-password"></label>
<button class="btn btn-primary" type="submit">Create account →</button></form>
<a class="portal-link" href="${pageContext.request.contextPath}/artist/login">Already registered? Log in</a>

</main></body></html>