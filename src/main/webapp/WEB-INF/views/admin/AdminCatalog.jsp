<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<!doctype html>
<html lang="en" data-staff-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Catalog — Melody</title>
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
</head><body class="staff-page admin-page" data-stats-url="${pageContext.request.contextPath}/admin/catalog-management?format=stats">
<div class="app-shell"><%@ include file="/WEB-INF/views/admin/AdminSidebar.jspf" %>
<main class="main-content studio">
  <header class="studio-top"><c:choose><c:when test="${not empty editSong}"><h1>Edit <em>track</em></h1><a class="btn" href="${pageContext.request.contextPath}/admin/catalog-management">← Catalog management</a></c:when><c:otherwise><h1>Manage your <em>library.</em></h1></c:otherwise></c:choose></header>

  <c:if test="${param.notice eq 'update'}"><p class="studio-notice" role="status">Track updated.</p></c:if>
  <c:if test="${param.notice eq 'hide' or param.notice eq 'delete'}"><p class="studio-notice" role="status">Track hidden from listeners.</p></c:if>
  <c:if test="${param.notice eq 'unhide'}"><p class="studio-notice" role="status">Track restored to the public catalog.</p></c:if>
  <c:if test="${param.notice eq 'purge'}"><p class="studio-notice" role="status">Track permanently deleted.</p></c:if>
  <c:if test="${not empty editSong}">
    <section class="studio-panel" id="catalog-editor">
      <h2>Edit track</h2>
      <form action="${pageContext.request.contextPath}/admin/catalog-management" method="post" class="studio-form" data-pending-text="Saving track…">
        <input type="hidden" name="action" value="update">
        <input type="hidden" name="id" value="${editSong.id}">
        <label>Song title<input name="title" required maxlength="180" value="<c:out value='${editSong.title}'/>"></label>
        <label>Artist<input name="artist" required maxlength="180" value="<c:out value='${editSong.artist}'/>"></label>
        <label>Album<input name="album" maxlength="180" value="<c:out value='${editSong.album}'/>"></label>
        <label>Genre<input name="genre" maxlength="80" value="<c:out value='${editSong.genre}'/>"></label>
        <label>Duration (seconds)<input name="duration" type="number" min="0" value="${editSong.durationSeconds}" required></label>
        <label>Cover image URL<input name="coverUrl" maxlength="600" value="<c:out value='${editSong.coverUrl}'/>"></label>
        <label>Audio URL<input name="audioUrl" maxlength="1000" required value="<c:out value='${editSong.audioUrl}'/>"></label>
        <div class="catalog-actions"><button class="btn btn-primary" type="submit">Save track</button><a class="btn" href="${pageContext.request.contextPath}/admin/catalog-management">Cancel</a></div>
      </form>
      <c:if test="${not empty editStatus}"><div class="catalog-actions editor-status-actions"><span class="studio-status status-${editStatus.review_status eq 'PENDING' ? 'pending' : editStatus.review_status eq 'REJECTED' and editStatus.review_note eq 'Withdrawn by artist' ? 'withdrawn' : editStatus.review_status eq 'REJECTED' ? 'rejected' : editStatus.is_active ? 'published' : 'hidden'}">${editStatus.review_status eq 'PENDING' ? 'Pending review' : editStatus.review_status eq 'REJECTED' and editStatus.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : editStatus.review_status eq 'REJECTED' ? 'Rejected' : editStatus.is_active ? 'Published' : 'Hidden'}</span><c:choose><c:when test="${editStatus.is_active}"><form action="${pageContext.request.contextPath}/admin/catalog-management" method="post" data-confirm="Hide this track from listeners?" data-pending-text="Hiding…"><input type="hidden" name="id" value="${editStatus.id}"><input class="hide-note" name="note" maxlength="500" aria-label="Optional reason for hiding" placeholder="Optional reason for hiding"><button class="studio-danger" name="action" value="hide">Hide</button></form></c:when>
<c:when test="${editStatus.review_status ne 'PENDING'}">
<c:if test="${editStatus.review_status eq 'APPROVED'}"><form action="${pageContext.request.contextPath}/admin/catalog-management" method="post"><input type="hidden" name="id" value="${editStatus.id}"><input type="hidden" name="csrf" value="<c:out value='${adminCatalogCsrf}'/>"><button class="btn btn-primary" name="action" value="unhide">Unhide</button></form></c:if>
<form action="${pageContext.request.contextPath}/admin/catalog-management" method="post" data-confirm="Permanently delete this hidden track? It will be removed from playlists, likes and history." data-pending-text="Deleting…"><input type="hidden" name="id" value="${editStatus.id}"><input type="hidden" name="csrf" value="<c:out value='${adminCatalogCsrf}'/>"><button class="studio-danger" name="action" value="purge">Delete permanently</button></form></c:when>
<c:otherwise><a class="btn" href="${pageContext.request.contextPath}/admin/reviews">Review submission</a></c:otherwise></c:choose></div></c:if>
    </section>
  </c:if>
  <c:if test="${empty editSong}"><section class="studio-panel" aria-label="Catalog tracks">
    <div class="section-heading"><h2>All tracks</h2><span class="count-pill">${pagerTotal} tracks</span></div>
<form class="studio-form catalog-page-filter" action="${pageContext.request.contextPath}/admin/catalog-management" method="get">
<label>Search tracks<input name="q" value="<c:out value='${param.q}'/>" placeholder="Title, artist or album"></label>
<label>Genre<select name="genre"><option value="">All genres</option><c:forEach var="filterGenre" items="${genreOptions}"><option value="<c:out value='${filterGenre}'/>" ${param.genre eq filterGenre ? 'selected' : ''}><c:out value="${filterGenre}"/></option></c:forEach></select></label>
<label>Status<select name="status"><option value="">All statuses</option><option value="published" ${param.status eq 'published'?'selected':''}>Published</option><option value="pending" ${param.status eq 'pending'?'selected':''}>Pending review</option><option value="hidden" ${param.status eq 'hidden'?'selected':''}>Hidden</option><option value="rejected" ${param.status eq 'rejected'?'selected':''}>Rejected</option><option value="withdrawn" ${param.status eq 'withdrawn'?'selected':''}>Withdrawn</option></select></label>
<label>Sort by<select name="sort"><option value="newest" ${empty param.sort or param.sort eq 'newest'?'selected':''}>Newest first</option><option value="oldest" ${param.sort eq 'oldest'?'selected':''}>Oldest first</option><option value="plays" ${param.sort eq 'plays'?'selected':''}>Most played</option><option value="likes" ${param.sort eq 'likes'?'selected':''}>Most liked</option></select></label>
<button class="btn btn-primary" type="submit">Filter</button><a class="btn" href="${pageContext.request.contextPath}/admin/catalog-management">Clear</a></form>
<c:if test="${empty songs}"><p>No matching tracks.</p></c:if>
    <c:forEach var="song" items="${songs}">
      <article class="catalog-track">
        <div class="catalog-track-name"><b><c:out value="${song.title}"/></b><small><c:out value="${song.artist}"/> · <c:out value="${song.genre}"/></small><small><fmt:formatNumber value="${song.display_plays}"/> plays · <fmt:formatNumber value="${song.display_likes}"/> likes · <fmt:formatDate value="${song.created_at}" pattern="dd MMM yyyy"/></small></div>
        <span class="studio-status status-${song.review_status eq 'PENDING' ? 'pending' : song.review_status eq 'REJECTED' and song.review_note eq 'Withdrawn by artist' ? 'withdrawn' : song.review_status eq 'REJECTED' ? 'rejected' : song.is_active ? 'published' : 'hidden'}">${song.review_status eq 'PENDING' ? 'Pending review' : song.review_status eq 'REJECTED' and song.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : song.review_status eq 'REJECTED' ? 'Rejected' : song.is_active ? 'Published' : 'Hidden'}</span>
        <div class="catalog-actions">
          <a class="btn" href="${pageContext.request.contextPath}/admin/catalog-management?edit=${song.id}">Edit</a>
<c:choose><c:when test="${song.is_active}"><form action="${pageContext.request.contextPath}/admin/catalog-management" method="post" data-confirm="Hide this track from listeners?" data-pending-text="Hiding…"><input type="hidden" name="id" value="${song.id}"><button class="studio-danger" name="action" value="hide">Hide</button></form></c:when>
<c:when test="${song.review_status ne 'PENDING'}">
<c:if test="${song.review_status eq 'APPROVED'}"><form action="${pageContext.request.contextPath}/admin/catalog-management" method="post"><input type="hidden" name="id" value="${song.id}"><input type="hidden" name="csrf" value="<c:out value='${adminCatalogCsrf}'/>"><button class="btn btn-primary" name="action" value="unhide">Unhide</button></form></c:if>
<form action="${pageContext.request.contextPath}/admin/catalog-management" method="post" data-confirm="Permanently delete this hidden track? It will be removed from playlists, likes and history." data-pending-text="Deleting…"><input type="hidden" name="id" value="${song.id}"><input type="hidden" name="csrf" value="<c:out value='${adminCatalogCsrf}'/>"><button class="studio-danger" name="action" value="purge">Delete permanently</button></form></c:when>
<c:otherwise><a class="btn" href="${pageContext.request.contextPath}/admin/reviews">Review submission</a></c:otherwise></c:choose>
        </div>
      </article>
    </c:forEach>
<%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %>
</section></c:if>
</main></div></body></html>
