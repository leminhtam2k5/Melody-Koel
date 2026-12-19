<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request unsuccessful — Melody</title>
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
</head><body class="auth-page">
  <a class="auth-brand" href="${pageContext.request.contextPath}/home"><span class="brand-icon" aria-hidden="true"></span><span class="brand-name">melody<span class="brand-dot">.</span></span></a>
  <main class="auth-card">
    <h1>Request unsuccessful</h1>
    <c:choose>
      <c:when test="${requestScope['jakarta.servlet.error.status_code'] ge 500}"><p>Melody couldn’t complete this request. Try again shortly.</p></c:when>
      <c:when test="${not empty requestScope['jakarta.servlet.error.message']}"><p><c:out value="${requestScope['jakarta.servlet.error.message']}"/></p></c:when>
      <c:otherwise><p>Check the address or return to your Melody home.</p></c:otherwise>
    </c:choose>
    <a class="btn btn-primary" href="${pageContext.request.contextPath}/home">Return to Melody</a>
  </main>
</body></html>
