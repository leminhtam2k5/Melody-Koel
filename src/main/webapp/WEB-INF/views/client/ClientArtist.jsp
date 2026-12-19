<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><c:out value="${publisher.username}"/> — Melody</title>
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
<c:url var="defaultCover" value="/assets/images/default-cover.svg"/>
</head><body><div class="app-shell">
<%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %>
<main class="main-content track-detail-page">
  <header class="topbar">
    <div class="history-buttons"><button type="button" onclick="history.back()" aria-label="Go back">‹</button><button type="button" onclick="history.forward()" aria-label="Go forward">›</button></div>
    <form class="search-form" action="${pageContext.request.contextPath}/search" method="get"><span>⌕</span><input name="q" placeholder="Find music, artists, albums..." aria-label="Search music" autocomplete="off"><kbd>ENTER</kbd></form>
    <div class="top-actions"><c:choose><c:when test="${not empty sessionScope.authUSER}"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></c:when><c:otherwise><a class="text-link" href="${pageContext.request.contextPath}/user/login">Log in</a><a class="btn btn-light btn-small" href="${pageContext.request.contextPath}/user/register">Sign up</a></c:otherwise></c:choose></div>
  </header>
  <section class="detail-information artist-profile-hero">
    <img class="detail-art" data-cover-image src="<c:out value='${empty publisher.cover ? defaultCover : publisher.cover}'/>" alt="">
    <div class="detail-copy">
      <span class="detail-kind">Artist</span>
      <h1><c:out value="${publisher.username}"/></h1>
      <c:if test="${publisher.username ne publisher.credited_artist}"><p class="detail-credit"><c:out value="${publisher.credited_artist}"/></p></c:if>
      <div class="detail-meta"><span>${publisher.follower_count} ${publisher.follower_count eq 1 ? 'follower' : 'followers'}</span><span>${publisher.track_count} ${publisher.track_count eq 1 ? 'track' : 'tracks'}</span></div>
      <%@ include file="/WEB-INF/views/client/ClientFollow.jspf" %>
    </div>
  </section>
  <section class="artist-profile-tracks"><div class="section-heading"><h2>Tracks</h2><span class="count-pill">${publisher.track_count}</span></div>
  <div class="song-grid home-release-grid" data-queue-group="Artist tracks">
    <c:forEach var="song" items="${songs}">
      <article class="track-card" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
        <div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button><button class="favorite-track" type="button" data-song-id="${song.id}" aria-label="Like <c:out value='${song.title}'/>">♡</button></div>
        <div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><div class="track-sub"><span><c:out value="${song.genre}"/></span><span><c:out value="${song.durationLabel}"/></span></div><%@ include file="/WEB-INF/views/client/ClientTrackCredit.jspf" %>
        <%@ include file="/WEB-INF/views/client/ClientTrackActions.jspf" %>
      </article>
    </c:forEach></div><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></section>
  <footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer>
</main></div>
<%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %>
</body></html>
