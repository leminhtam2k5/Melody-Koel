<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<!doctype html><html lang="en" data-staff-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Albums — Melody</title>
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
</head><body class="staff-page admin-page" data-stats-url="${pageContext.request.contextPath}/admin/catalog-management?format=stats"><div class="app-shell"><%@ include file="/WEB-INF/views/admin/AdminSidebar.jspf" %><main class="main-content studio">
<header class="studio-top"><div><h1><c:choose><c:when test="${not empty selectedAlbum}"><c:out value="${selectedAlbum.album}"/></c:when><c:otherwise>Album <em>management</em></c:otherwise></c:choose></h1><c:if test="${not empty selectedAlbum}"><p><c:out value="${selectedAlbum.artist}"/> · ${selectedAlbum.track_count} ${selectedAlbum.track_count eq 1 ? 'track' : 'tracks'} · ${selectedAlbum.published} published · ${selectedAlbum.pending} pending</p></c:if></div><c:if test="${not empty selectedAlbum}"><a class="btn" href="${pageContext.request.contextPath}/admin/albums">← All albums</a></c:if></header>
<c:if test="${param.notice eq 'renamed'}"><p class="studio-notice" role="status">Album renamed. Track review statuses have been preserved.</p></c:if>
<c:choose><c:when test="${empty selectedAlbum}">
<section class="studio-panel"><div class="section-heading"><h2>All albums</h2><span class="count-pill">${pagerTotal} albums</span></div>
<form class="studio-form catalog-page-filter" method="get" action="${pageContext.request.contextPath}/admin/albums"><label>Search albums<input name="q" placeholder="Album or artist" value="<c:out value='${param.q}'/>"></label><button class="btn btn-primary">Search</button><a class="btn" href="${pageContext.request.contextPath}/admin/albums">Clear</a></form>
<c:if test="${empty albums}"><p>No matching albums.</p></c:if>
<c:forEach var="album" items="${albums}">
<c:url var="albumLink" value="/admin/albums"><c:param name="album" value="${album.album}"/><c:param name="artist" value="${album.artist}"/></c:url>
<article class="catalog-track"><div style="display:flex;align-items:center;gap:12px;min-width:0">
<c:set var="albumCover" value="${empty album.cover ? pageContext.request.contextPath.concat('/assets/images/default-cover.svg') : album.cover}"/>
<c:if test="${albumCover.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="albumCover" value="${albumCover.concat('?portal=admin')}"/></c:if>
<img loading="lazy" data-cover-image src="<c:out value='${albumCover}'/>" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:9px;flex:none">
<div class="catalog-track-name"><b><c:out value="${album.album}"/></b><small><c:out value="${album.artist}"/> · ${album.track_count} ${album.track_count eq 1 ? 'track' : 'tracks'}</small></div></div>
<span class="studio-status status-${album.published gt 0 ? 'published' : 'hidden'}">${album.published} published</span><div class="catalog-actions"><a class="btn btn-primary" href="<c:out value='${albumLink}'/>">View album →</a></div></article>
</c:forEach><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></section>
</c:when><c:otherwise>
<section class="studio-panel"><h2>Album details</h2>
<form class="studio-form" method="post" action="${pageContext.request.contextPath}/admin/albums" data-confirm="Rename this album for all of its tracks? Review and playback status will not change." data-pending-text="Renaming…">
<input type="hidden" name="action" value="renameAlbum"><input type="hidden" name="album" value="<c:out value='${selectedAlbum.album}'/>"><input type="hidden" name="artist" value="<c:out value='${selectedAlbum.artist}'/>"><input type="hidden" name="csrf" value="<c:out value='${adminAlbumCsrf}'/>">
<label>Album name<input name="newName" required maxlength="180" value="<c:out value='${selectedAlbum.album}'/>"></label><button class="btn btn-primary" type="submit">Rename album</button>
</form></section>
<section class="studio-panel"><div class="section-heading"><h2>Tracks in this album</h2><span class="count-pill">${pagerTotal} ${pagerTotal eq 1 ? 'track' : 'tracks'}</span></div>
<c:forEach var="song" items="${albumTracks}"><article class="catalog-track"><div class="catalog-track-name"><b><c:out value="${song.title}"/></b><small><c:out value="${song.genre}"/> · <fmt:formatNumber value="${song.display_plays}"/> plays · <fmt:formatNumber value="${song.display_likes}"/> likes</small></div><span class="studio-status status-${song.review_status eq 'PENDING' ? 'pending' : song.review_status eq 'REJECTED' and song.review_note eq 'Withdrawn by artist' ? 'withdrawn' : song.review_status eq 'REJECTED' ? 'rejected' : song.is_active ? 'published' : 'hidden'}">${song.review_status eq 'PENDING' ? 'Pending review' : song.review_status eq 'REJECTED' and song.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : song.review_status eq 'REJECTED' ? 'Rejected' : song.is_active ? 'Published' : 'Hidden'}</span><div class="catalog-actions"><a class="btn" href="${pageContext.request.contextPath}/admin/catalog-management?edit=${song.id}">Edit track</a></div></article></c:forEach>
<%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></section>
</c:otherwise></c:choose>
</main></div></body></html>
