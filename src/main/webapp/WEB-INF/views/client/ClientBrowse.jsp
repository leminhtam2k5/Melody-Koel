<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui>
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Explore — Melody</title>
  <%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
  <c:url var="defaultCover" value="/assets/images/default-cover.svg"/>
</head>
<body><div class="app-shell">
<%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %>
<main class="main-content">
  <header class="topbar">
    <div class="history-buttons"><button type="button" onclick="history.back()" aria-label="Go back">‹</button><button type="button" onclick="history.forward()" aria-label="Go forward">›</button></div>
    <form class="search-form" action="${pageContext.request.contextPath}/search" method="get"><span>⌕</span><input name="q" aria-label="Search music" placeholder="Find music, artists, albums..." autocomplete="off"><kbd>ENTER</kbd></form>
    <div class="top-actions"><c:choose><c:when test="${not empty sessionScope.authUSER}"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></c:when><c:otherwise><a class="text-link" href="${pageContext.request.contextPath}/user/login">Log in</a><a class="btn btn-light btn-small" href="${pageContext.request.contextPath}/user/register">Sign up</a></c:otherwise></c:choose></div>
  </header>

  <section class="section page-section explore-page ${not empty selectedFilter ? 'catalog-results' : ''}">
    <div class="browse-intro explore-intro catalog-intro">
      <div><h1 class="page-title">Explore <em>music</em></h1><p class="page-subtitle">Browse the complete music catalog.</p></div>
      <div class="catalog-total"><b><c:out value="${trackCount}"/></b><span>published tracks</span></div>
    </div>
    <nav class="catalog-nav" aria-label="Explore catalog">
      <a class="mood-chip ${empty selectedFilter and not albumsOnly ? 'active' : ''}" href="${pageContext.request.contextPath}/browse" aria-current="${empty selectedFilter and not albumsOnly}">Browse</a>
      <a class="mood-chip ${albumsOnly ? 'active' : ''}" href="${pageContext.request.contextPath}/browse?view=albums" aria-current="${albumsOnly}">Albums</a>
      <a class="mood-chip ${allTracks ? 'active' : ''}" href="${pageContext.request.contextPath}/browse?view=all" aria-current="${allTracks}">All tracks</a>
    </nav>

    <c:if test="${empty selectedFilter and not albumsOnly}">
    <section class="explore-section" aria-labelledby="explore-genres-title">
      <div class="section-heading explore-section-heading"><div><h2 id="explore-genres-title">Genres</h2></div></div>
      <div class="browse-genres explore-genres">
        <c:forEach var="genre" items="${genres}"><c:url var="genreLink" value="/browse"><c:param name="genre" value="${genre.genre}"/></c:url><a class="browse-genre ${selectedGenre eq genre.genre ? 'active' : ''}" aria-current="${selectedGenre eq genre.genre}" href="<c:out value='${genreLink}'/>"><strong><c:out value="${genre.genre}"/></strong><small>${genre.track_count} ${genre.track_count eq 1 ? 'track' : 'tracks'}</small><span class="genre-arrow" aria-hidden="true"><c:choose><c:when test="${selectedGenre eq genre.genre}">✓</c:when><c:otherwise>→</c:otherwise></c:choose></span></a></c:forEach>
      </div>
      <c:if test="${empty genres}"><p>No genres available yet.</p></c:if>
    </section>

    </c:if>
    <c:if test="${empty selectedFilter}">
    <section class="explore-section" aria-labelledby="explore-albums-title">
      <div class="section-heading explore-section-heading"><div><h2 id="explore-albums-title">Albums</h2></div></div>
      <div class="browse-grid explore-albums">
        <c:forEach var="album" items="${albums}"><c:url var="albumLink" value="/browse"><c:param name="album" value="${album.album}"/><c:param name="artist" value="${album.artist}"/></c:url>
          <a class="browse-album" href="<c:out value='${albumLink}'/>"><c:choose><c:when test="${not empty album.cover}"><img loading="lazy" src="<c:out value='${album.cover}'/>" alt=""></c:when><c:otherwise><img src="${defaultCover}" alt=""></c:otherwise></c:choose><strong><c:out value="${album.album}"/></strong><small><c:out value="${album.artist}"/> · ${album.track_count} ${album.track_count eq 1 ? 'track' : 'tracks'}</small></a>
        </c:forEach>
      </div>
      <c:if test="${empty albums}"><p>No albums published yet.</p></c:if>
<c:if test="${albumsOnly}"><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></c:if>
    </section>

    </c:if>
    <c:if test="${not empty selectedGenre or allTracks}">
      <div class="mood-row catalog-filter-row" aria-label="Filter tracks by genre">
        <c:forEach var="genre" items="${genres}">
          <c:url var="genreLink" value="/browse"><c:param name="genre" value="${genre.genre}"/></c:url>
          <a class="mood-chip ${selectedGenre eq genre.genre ? 'active' : ''}" aria-current="${selectedGenre eq genre.genre}" href="<c:out value='${genreLink}'/>"><c:out value="${genre.genre}"/></a>
        </c:forEach>
      </div>
    </c:if>
    <c:if test="${not albumsOnly}">
    <c:if test="${not empty selectedAlbum and not empty discovery}"><div class="album-detail"><img src="<c:out value='${empty albumCover ? defaultCover : albumCover}'/>" alt=""><div><span class="eyebrow">ALBUM</span><h2><c:out value="${selectedAlbum}"/></h2><p><c:out value="${selectedArtist}"/> · ${pagerTotal} tracks</p><a class="text-link" href="${pageContext.request.contextPath}/browse?view=albums">← All albums</a></div></div></c:if>
    <section class="explore-section" aria-labelledby="discover-tracks-title">
      <div class="section-heading explore-section-heading">
        <div><h2 id="discover-tracks-title"><c:choose><c:when test="${not empty selectedAlbum}">Tracks</c:when><c:when test="${not empty selectedFilter}"><c:out value="${selectedFilter}"/></c:when><c:otherwise>Explore mix</c:otherwise></c:choose></h2>
          <p><c:choose><c:when test="${not empty selectedFilter}">${pagerTotal} ${pagerTotal eq 1 ? 'track' : 'tracks'}<c:if test="${not allTracks}"> · <a class="see-all" href="${pageContext.request.contextPath}/browse">Clear filter ✕</a></c:if></c:when><c:otherwise>Sample different genres in one queue.</c:otherwise></c:choose></p></div>
        <c:if test="${not empty discovery}"><button class="btn explore-play-all" type="button" data-play-all>▶ ${empty selectedFilter ? 'Play mix' : 'Play all'}</button></c:if>
      </div>
      <div class="explore-tracks catalog-tracklist">
        <c:if test="${not empty discovery}"><div class="catalog-track-labels" aria-hidden="true"><span>Track</span><span>Genre</span><span>Time</span><span>Actions</span></div></c:if>
        <c:forEach var="song" items="${discovery}">
          <article class="track-card explore-track" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>">
            <div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button" aria-label="Play <c:out value='${song.title}'/>">▶</button></div>
            <div class="explore-track-info"><div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><div class="track-sub catalog-mobile-meta"><span><c:out value="${song.genre}"/></span><span><c:out value="${song.durationLabel}"/></span></div><%@ include file="/WEB-INF/views/client/ClientTrackCredit.jspf" %></div>
            <span class="catalog-genre"><c:out value="${song.genre}"/></span>
            <span class="catalog-duration"><c:out value="${song.durationLabel}"/></span>
            <button class="favorite-track" type="button" data-song-id="${song.id}" aria-label="Like <c:out value='${song.title}'/>">♡</button>
            <%@ include file="/WEB-INF/views/client/ClientTrackActions.jspf" %>
          </article>
        </c:forEach>
      </div>
      <%@ include file="/WEB-INF/views/client/ClientFullQueue.jspf" %>
<c:if test="${not empty selectedFilter}"><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></c:if>
<c:if test="${empty discovery}"><div class="empty-state"><div>♫</div><c:choose><c:when test="${not empty selectedFilter}"><h3>No matching tracks</h3><p>Try another genre or clear the filter.</p></c:when><c:otherwise><h3>No tracks published yet</h3><p>New releases will appear here once approved.</p></c:otherwise></c:choose></div></c:if>
    </section>
    </c:if>
  </section>
  <footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer>
</main></div>
<%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %>
</body></html>
