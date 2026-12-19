<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Melody — Feel every beat</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
<c:url var="defaultCover" value="/assets/images/default-cover.svg"/></head><body><div class="app-shell">
<%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %>
<main class="main-content home-page">
<header class="topbar">
  <div class="history-buttons"><button onclick="history.back()" aria-label="Go back">‹</button><button onclick="history.forward()" aria-label="Go forward">›</button></div>
  <form class="search-form" action="${pageContext.request.contextPath}/search" method="get"><span>⌕</span><input name="q" placeholder="What do you want to listen to?" autocomplete="off"><kbd>ENTER</kbd></form>
  <div class="top-actions"><c:choose><c:when test="${not empty sessionScope.authUSER}"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></c:when><c:otherwise><a class="text-link" href="${pageContext.request.contextPath}/user/login">Log in</a><a class="btn btn-light btn-small" href="${pageContext.request.contextPath}/user/register">Sign up</a></c:otherwise></c:choose></div>
</header>
<h1 class="home-page-heading">Home</h1>
<c:if test="${not empty featuredSong and empty selectedGenre}">
<section class="hero hero-featured" data-featured-track data-song-id="${featuredSong.id}" data-title="<c:out value='${featuredSong.title}'/>" data-artist="<c:out value='${featuredSong.artist}'/>" data-audio="<c:out value='${featuredSong.audioUrl}'/>" data-cover="<c:out value='${featuredSong.coverUrl}'/>">
  <img class="hero-backdrop" data-cover-image src="<c:out value='${empty featuredSong.coverUrl ? defaultCover : featuredSong.coverUrl}'/>" alt="" aria-hidden="true">
  <div class="hero-copy">
    <span class="eyebrow"><span class="eyebrow-dot"></span><span data-featured-label><c:choose><c:when test="${featuredSong.playCount + featuredSong.likeCount gt 0}">COMMUNITY FAVORITE</c:when><c:otherwise>FEATURED TRACK</c:otherwise></c:choose></span></span>
    <h2 class="hero-feature-title"><c:out value="${featuredSong.title}"/></h2>
    <p class="hero-featured-artist"><c:out value="${featuredSong.artist}"/><c:if test="${not empty featuredSong.genre}"> <span>·</span> <c:out value="${featuredSong.genre}"/></c:if></p>
    <div class="hero-stats" aria-label="Community popularity">
      <span title="Qualified plays by signed-in listeners; totals may include demo activity"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 14v-3a8 8 0 0 1 16 0v3M4 14v4a2 2 0 0 0 2 2h2v-8H6a2 2 0 0 0-2 2Zm16 0v4a2 2 0 0 1-2 2h-2v-8h2a2 2 0 0 1 2 2Z"/></svg><b data-play-count>${featuredSong.playCount}</b><span data-play-label>${featuredSong.playCount eq 1 ? 'play' : 'plays'}</span></span>
      <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><b>${featuredSong.likeCount}</b> ${featuredSong.likeCount eq 1 ? 'like' : 'likes'}</span>
    </div>
    <c:if test="${featuredSong.demoEngagement}"><small class="engagement-demo-note hero-demo-note">Includes demo activity</small></c:if>
    <button class="btn btn-primary hero-play" type="button" data-featured-play><span aria-hidden="true" class="hero-play-icon">▶</span><span class="hero-play-label">Play now</span></button>
  </div>
  <div class="hero-art hero-artwork" aria-hidden="true"><div class="hero-record-display"><div class="vinyl"><div class="vinyl-label">M<span>♫</span></div></div><img class="hero-album-cover" data-cover-image src="<c:out value='${empty featuredSong.coverUrl ? defaultCover : featuredSong.coverUrl}'/>" alt=""></div></div>
</section>
</c:if>
<c:if test="${not empty sessionScope.authUSER and empty selectedGenre and not empty recentTracks}">
<section class="section home-recent">
  <h2>Jump back in</h2>
    <div class="home-recent-grid" data-queue-group="Home · Recently played">
      <c:forEach var="song" items="${recentTracks}" end="0">
        <article class="track-card home-recent-item" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
          <div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button></div>
          <div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><span class="home-recent-play" aria-hidden="true">▶</span>
        </article>
      </c:forEach>
    </div>
  <a class="see-all home-history-link" href="${pageContext.request.contextPath}/library/history">View history →</a>
</section>
</c:if>
<c:if test="${empty selectedGenre}">
<section class="section home-charts" id="top-charts" aria-labelledby="chart-heading">
  <div class="section-heading"><h2 id="chart-heading">Top Charts</h2><div class="chart-heading-actions"><span class="chart-period">All-time plays</span><a class="btn chart-more" href="${pageContext.request.contextPath}/charts">View Top 30 →</a></div></div>
  <%@ include file="/WEB-INF/views/client/ClientChartList.jspf" %>
</section>
</c:if>
<c:if test="${not empty sessionScope.authUSER and empty selectedGenre}">
<section class="section playlist-preview home-playlists"><div class="section-heading"><div><h2>Your playlists</h2></div><a class="see-all" href="${pageContext.request.contextPath}/library/playlists">View library →</a></div>
<div class="playlist-grid"><c:forEach var="pl" items="${playlists}" end="3"><a class="playlist-card" href="${pageContext.request.contextPath}/library/playlist?id=${pl.id}"><span class="playlist-art playlist-cover tone-${pl.id mod 5}" aria-hidden="true"><span class="playlist-monogram"><c:out value="${pl.initial}"/></span><c:if test="${not empty pl.coverUrl}"><img data-playlist-cover src="<c:out value='${pl.coverUrl}'/>" alt="" loading="lazy"></c:if></span><b><c:out value="${pl.name}"/></b><small>${pl.songCount} ${pl.songCount eq 1 ? 'song' : 'songs'}</small></a></c:forEach><a class="playlist-card create-card" href="${pageContext.request.contextPath}/library/playlists"><span class="playlist-art">＋</span><b>Create a playlist</b><small>Start a collection</small></a></div>
</section>
</c:if>
<c:if test="${empty selectedGenre and not empty followingTracks}">
<section class="section home-followed">
  <div class="section-heading"><h2>From artists you follow</h2><a class="see-all" data-home-artists href="${pageContext.request.contextPath}/home?artists=following">Following →</a></div>
  <div class="home-followed-grid" data-queue-group="Home · Following">
    <c:forEach var="song" items="${followingTracks}">
      <article class="track-card home-recent-item" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
        <div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button></div>
        <div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><span class="home-recent-play" aria-hidden="true">▶</span>
      </article>
    </c:forEach>
  </div>
</section>
</c:if>
<section class="section home-releases" id="discover">
  <div class="section-heading"><h2><c:choose><c:when test="${not empty selectedGenre}"><c:out value="${selectedGenre}"/> tracks</c:when><c:otherwise>New releases</c:otherwise></c:choose></h2>
  <c:choose><c:when test="${not empty selectedGenre}"><a class="see-all" data-home-filter href="${pageContext.request.contextPath}/home">Clear filter ✕</a></c:when><c:otherwise><a class="see-all" href="${pageContext.request.contextPath}/browse?view=all">Browse all tracks →</a></c:otherwise></c:choose></div>
  <div class="song-grid home-release-grid" data-queue-group="${empty selectedGenre ? 'Home · New releases' : 'Genre: '.concat(selectedGenre)}">
    <c:forEach var="song" items="${songs}">
      <article class="track-card" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
        <div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button><button class="favorite-track" type="button" data-song-id="${song.id}" aria-label="Like <c:out value='${song.title}'/>">♡</button></div>
        <div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><div class="track-sub"><span><c:out value="${song.genre}"/></span><span><c:out value="${song.durationLabel}"/></span></div><%@ include file="/WEB-INF/views/client/ClientTrackCredit.jspf" %>
        <%@ include file="/WEB-INF/views/client/ClientTrackActions.jspf" %>
      </article>
    </c:forEach>
  </div>
  <c:if test="${not empty selectedGenre}"><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></c:if>
<c:if test="${empty songs}"><div class="empty-state"><div>♫</div><h3>No tracks available</h3><p>New releases will appear here when published.</p></div></c:if>
</section>
<c:if test="${empty selectedGenre}">
  <section class="section home-artists" id="home-artists">
    <div class="section-heading artist-section-heading">
      <h2><c:choose><c:when test="${artistView eq 'following'}">Following</c:when><c:when test="${artistView eq 'all'}">All artists</c:when><c:otherwise>Artists to follow</c:otherwise></c:choose></h2>
      <div class="artist-view-links">
        <c:if test="${artistView ne 'suggested'}"><a class="see-all" data-home-artists href="${pageContext.request.contextPath}/home">Suggested</a></c:if>
        <c:if test="${artistView ne 'all'}"><a class="see-all" data-home-artists href="${pageContext.request.contextPath}/home?artists=all">All artists</a></c:if>
        <c:if test="${not empty sessionScope.authUSER and artistView ne 'following'}"><a class="see-all" data-home-artists href="${pageContext.request.contextPath}/home?artists=following">Following →</a></c:if>
      </div>
    </div>
    <div class="home-artist-grid">
      <c:forEach var="publisher" items="${artistCards}">
        <article class="home-artist-card">
          <a class="home-artist-identity" href="${pageContext.request.contextPath}/artist-profile?id=${publisher.id}" title="Open artist profile: <c:out value='${publisher.username}'/>">
            <img class="publisher-art" data-cover-image src="<c:out value='${empty publisher.cover ? defaultCover : publisher.cover}'/>" alt="" loading="lazy">
            <span class="publisher-copy"><strong><c:out value="${publisher.username}"/></strong><c:if test="${publisher.username ne publisher.credited_artist}"><small><c:out value="${publisher.credited_artist}"/></small></c:if><small>${publisher.follower_count} ${publisher.follower_count eq 1 ? 'follower' : 'followers'}</small></span>
          </a>
          <%@ include file="/WEB-INF/views/client/ClientFollow.jspf" %>
        </article>
      </c:forEach>
    </div>
    <%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %>
<c:if test="${empty artistCards}"><p class="artist-empty"><c:choose><c:when test="${artistView eq 'following'}">You haven't followed any artists yet. Select Suggested or All artists to find someone.</c:when><c:otherwise>No artist accounts have published tracks yet.</c:otherwise></c:choose></p></c:if>
  </section>
</c:if>
<footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer>
</main></div>
<%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %>
</body></html>
