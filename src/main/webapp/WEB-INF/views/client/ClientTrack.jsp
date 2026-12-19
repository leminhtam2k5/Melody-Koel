<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><c:out value="${song.title}"/> — Melody</title>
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
  <article class="track-card detail-card" data-track-detail data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
    <div class="detail-top">
      <img class="detail-art" data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="Cover for <c:out value='${song.title}'/>">
      <div class="detail-copy">
        <span class="detail-kind">Track</span>
        <h1><c:out value="${song.title}"/></h1>
        <p class="detail-credit"><c:out value="${song.artist}"/></p>
        <div class="detail-meta"><span><c:out value="${song.genre}"/></span><span><c:out value="${song.durationLabel}"/></span></div>
        <div class="detail-actions">
          <div class="detail-play-control"><button class="play-track detail-play" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button><span>Play track</span></div>
          <button type="button" class="favorite-track detail-like" data-song-id="${song.id}" aria-label="Like <c:out value='${song.title}'/>">♡</button>
          <%@ include file="/WEB-INF/views/client/ClientTrackActions.jspf" %>
        </div>
        <div class="detail-stats"><span>▶ <b data-detail-plays>${song.playCount}</b> plays</span><span>♡ <b data-detail-likes>${song.likeCount}</b> likes</span><c:if test="${song.demoEngagement}"><small class="engagement-demo-note">Includes demo activity</small></c:if></div>
      </div>
    </div>
    <div class="detail-timeline">
      <span id="detail-current-time">0:00</span>
      <input id="detail-seek" aria-label="Track playback progress" type="range" min="0" max="100" value="0" disabled>
      <span id="detail-total-time" data-duration="${song.durationLabel}"><c:out value="${song.durationLabel}"/></span>
    </div>
  </article>
  <div class="detail-info-grid">
    <section class="detail-information"><h2>Track details</h2>
      <dl><div><dt>Artist credit</dt><dd><c:out value="${song.artist}"/></dd></div><div><dt>Album</dt><dd><c:out value="${empty song.album ? 'Single' : song.album}"/></dd></div><div><dt>Genre</dt><dd><c:out value="${empty song.genre ? 'Uncategorized' : song.genre}"/></dd></div><div><dt>Duration</dt><dd><c:out value="${song.durationLabel}"/></dd></div></dl>
      <%@ include file="/WEB-INF/views/client/ClientTrackCredit.jspf" %>
    </section>
    <c:if test="${not empty publisher}">
      <section class="detail-publisher"><div class="detail-publisher-head"><h2>Published by</h2><%@ include file="/WEB-INF/views/client/ClientFollow.jspf" %></div>
        <a class="detail-publisher-row" href="${pageContext.request.contextPath}/artist-profile?id=${publisher.id}">
          <img class="publisher-art" data-cover-image src="<c:out value='${empty publisher.cover ? defaultCover : publisher.cover}'/>" alt="">
          <div class="publisher-copy"><strong><c:out value="${publisher.username}"/></strong><small>${publisher.follower_count} ${publisher.follower_count eq 1 ? 'follower' : 'followers'} · ${publisher.track_count} ${publisher.track_count eq 1 ? 'track' : 'tracks'}</small></div>
        </a>
      </section>
    </c:if>
  </div>
  <footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer>
</main></div>
<%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %>
</body></html>
