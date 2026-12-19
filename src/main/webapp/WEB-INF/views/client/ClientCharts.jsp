<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Top 30 — Melody</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
<c:url var="defaultCover" value="/assets/images/default-cover.svg"/></head><body><div class="app-shell">
<%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %>
<main class="main-content charts-page">
<header class="topbar">
  <div class="history-buttons"><button onclick="history.back()" aria-label="Go back">‹</button><button onclick="history.forward()" aria-label="Go forward">›</button></div>
  <form class="search-form" action="${pageContext.request.contextPath}/search" method="get"><span>⌕</span><input name="q" placeholder="What do you want to listen to?" autocomplete="off"><kbd>ENTER</kbd></form>
  <div class="top-actions"><c:choose><c:when test="${not empty sessionScope.authUSER}"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></c:when><c:otherwise><a class="text-link" href="${pageContext.request.contextPath}/user/login">Log in</a><a class="btn btn-light btn-small" href="${pageContext.request.contextPath}/user/register">Sign up</a></c:otherwise></c:choose></div>
</header>
<section class="section full-charts" id="top-charts" aria-labelledby="chart-heading">
  <div class="chart-page-head"><div><h1 id="chart-heading">Top 30</h1><p>Most played tracks · All time</p></div><a class="btn chart-more" href="${pageContext.request.contextPath}/home">← Back to Home</a></div>
  <%@ include file="/WEB-INF/views/client/ClientChartList.jspf" %>
</section>
<footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer>
</main></div>
<%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %>
</body></html>
