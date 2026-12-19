<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-client-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Your Library — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %><c:url var="defaultCover" value="/assets/images/default-cover.svg"/></head>
<body><div class="app-shell"><%@ include file="/WEB-INF/views/client/ClientSidebar.jspf" %><main class="main-content">
<header class="topbar"><div class="history-buttons"><a href="${pageContext.request.contextPath}/home">‹</a></div><form class="search-form" action="${pageContext.request.contextPath}/search"><span>⌕</span><input name="q" placeholder="Search songs, artists, albums..."></form><div class="top-actions"><span class="welcome">Hey, <b><c:out value="${sessionScope.authUSER.username}"/></b></span></div></header>
<section class="section page-section"><span class="eyebrow">YOUR PERSONAL SPACE</span><h1 class="page-title"><c:out value="${pageTitle}"/> <em>on Melody</em></h1>
<c:choose><c:when test="${viewType eq 'playlists'}">
<div class="create-playlist-panel"><div><b>Make a playlist</b><span>Collect the tracks that belong together.</span></div><form action="${pageContext.request.contextPath}/library/create" method="post"><input name="name" maxlength="80" placeholder="Give your playlist a name..." required><button class="btn btn-primary" type="submit">Create +</button></form></div>
<div class="playlist-grid library-playlists">
  <c:forEach var="pl" items="${playlists}">
    <article class="playlist-tile playlist-tile-managed">
      <div class="playlist-card-main">
        <a class="playlist-card" href="${pageContext.request.contextPath}/library/playlist?id=${pl.id}"><span class="playlist-art playlist-cover tone-${pl.id mod 5}" aria-hidden="true"><span class="playlist-monogram"><c:out value="${pl.initial}"/></span><c:if test="${not empty pl.coverUrl}"><img data-playlist-cover src="<c:out value='${pl.coverUrl}'/>" alt="" loading="lazy"></c:if></span><div class="playlist-card-copy"><b><c:out value="${pl.name}"/></b><small>${pl.songCount} ${pl.songCount eq 1 ? 'song' : 'songs'}</small></div></a>
        <div class="playlist-card-actions">
          <button class="playlist-icon-button" type="button" data-playlist-rename aria-controls="rename-playlist-${pl.id}" aria-expanded="false" aria-label="Rename <c:out value='${pl.name}'/>" title="Rename playlist"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 5 4 4M4 20l4.5-1 12-12-3.5-3.5-12 12L4 20Z"/></svg></button>
          <form action="${pageContext.request.contextPath}/library/delete" method="post" data-confirm="Delete this playlist? Its songs will remain in Melody.">
            <input type="hidden" name="playlistId" value="${pl.id}">
            <button class="playlist-icon-button playlist-delete" type="submit" aria-label="Delete <c:out value='${pl.name}'/>" title="Delete playlist"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
          </form>
        </div>
      </div>
      <form id="rename-playlist-${pl.id}" class="playlist-rename-form" action="${pageContext.request.contextPath}/library/rename" method="post" hidden>
        <input type="hidden" name="playlistId" value="${pl.id}">
        <label for="playlist-name-${pl.id}">Playlist name</label><input id="playlist-name-${pl.id}" name="name" value="<c:out value='${pl.name}'/>" maxlength="80" required>
        <div class="rename-playlist-actions"><button class="btn rename-playlist-cancel" type="button" data-playlist-rename-cancel>Cancel</button><button class="btn btn-primary" type="submit">Save</button></div>
      </form>
    </article>
  </c:forEach>
</div>
<c:if test="${empty playlists}"><div class="empty-state"><div>＋</div><h3>No playlists yet</h3><p>Create one above and start collecting your favorite songs.</p></div></c:if>
</c:when><c:otherwise>
<c:if test="${not empty playlistId}">
  <div class="playlist-toolbar">
    <p>${pagerTotal} ${pagerTotal eq 1 ? 'song' : 'songs'}</p>
    <button type="button" class="btn btn-primary" data-play-all ${empty songs ? 'disabled' : ''}>▶ Play All</button>
  </div>
</c:if>
<div class="song-grid"><c:forEach var="song" items="${songs}"><article class="track-card" tabindex="0" aria-label="Track: <c:out value='${song.title}'/>" data-song-id="${song.id}" data-title="<c:out value='${song.title}'/>" data-artist="<c:out value='${song.artist}'/>" data-audio="<c:out value='${song.audioUrl}'/>" data-cover="<c:out value='${song.coverUrl}'/>"><div class="cover-wrap"><img data-cover-image src="<c:out value='${empty song.coverUrl ? defaultCover : song.coverUrl}'/>" alt="" loading="lazy"><button class="play-track" type="button">▶</button><button class="favorite-track" type="button" data-song-id="${song.id}">♡</button></div><div class="track-meta"><b><c:out value="${song.title}"/></b><span><c:out value="${song.artist}"/></span></div><div class="track-sub"><span><c:out value="${song.genre}"/></span><span><c:out value="${song.durationLabel}"/></span></div><%@ include file="/WEB-INF/views/client/ClientTrackCredit.jspf" %><%@ include file="/WEB-INF/views/client/ClientTrackActions.jspf" %><c:if test="${not empty playlistId}"><form class="playlist-remove-form" action="${pageContext.request.contextPath}/library/remove" method="post"><input type="hidden" name="playlistId" value="${playlistId}"><input type="hidden" name="songId" value="${song.id}"><button class="remove-track" type="submit" aria-label="Remove <c:out value='${song.title}'/> from playlist" title="Remove from playlist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg><span>Remove from playlist</span></button></form></c:if></article></c:forEach></div>
<c:if test="${empty songs}"><div class="empty-state"><div>♫</div><h3>Nothing here yet</h3><p>Go explore some music and add tracks to your collection.</p><a class="btn btn-primary" href="${pageContext.request.contextPath}/browse">Explore music →</a></div></c:if>
</c:otherwise></c:choose><%@ include file="/WEB-INF/views/client/ClientFullQueue.jspf" %><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></section><footer class="site-footer">© 2026 MELODY <a class="music-credits" href="${pageContext.request.contextPath}/assets/catalog/credits.html">Music credits</a></footer></main></div><%@ include file="/WEB-INF/views/client/ClientPlayer.jspf" %></body></html>
