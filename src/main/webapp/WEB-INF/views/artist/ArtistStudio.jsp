<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html><html lang="en" data-staff-ui><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${empty editId ? 'Artist Studio' : 'Edit track'} — Melody</title><%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %></head><body class="staff-page" data-stats-url="${pageContext.request.contextPath}/artist/my-releases?format=stats">
<div class="app-shell"><%@ include file="/WEB-INF/views/artist/ArtistSidebar.jspf" %>
<main class="main-content studio"><div class="studio-top"><div><span class="eyebrow">MELODY FOR ARTISTS</span><c:choose><c:when test="${not empty editId}"><h1>Edit <em>track</em></h1><p>Update your track before submitting it for review.</p></c:when><c:otherwise><h1>Artist <em>Studio</em></h1><p>Release your music and manage your own catalog.</p></c:otherwise></c:choose></div><c:if test="${not empty editId}"><a class="btn" href="${pageContext.request.contextPath}/artist/my-releases">← My releases</a></c:if></div>
<c:if test="${param.uploaded eq '1'}"><p class="studio-notice">Track submitted successfully. Awaiting admin review.</p></c:if>
<c:if test="${param.resubmitted eq '1'}"><p class="studio-notice" role="status">Track updated and sent back for admin review.</p></c:if>
<c:if test="${param.deleted eq '1'}"><p class="studio-notice" role="status">Track deleted successfully.</p></c:if>
<c:if test="${empty artistTab or artistTab eq 'releases'}">
<section id="releases" class="studio-panel"><h2>${empty editId ? 'My releases' : 'Track details'}</h2><c:if test="${empty editId}"><div class="studio-stats dashboard-metrics release-metrics" aria-label="Release statistics"><div class="studio-metric"><span>YOUR TRACKS</span><strong data-stat="total"><c:out value="${stats.total}"/></strong></div><div class="studio-metric metric-published"><span>PUBLISHED</span><strong data-stat="published"><c:out value="${stats.published}"/></strong></div><div class="studio-metric metric-pending"><span>PENDING REVIEW</span><strong data-stat="pending"><c:out value="${stats.pending}"/></strong></div><div class="studio-metric metric-hidden"><span>HIDDEN</span><strong data-stat="hidden"><c:out value="${stats.hidden}"/></strong></div><div class="studio-metric metric-rejected"><span>REJECTED</span><strong data-stat="rejected"><c:out value="${stats.rejected}"/></strong></div><div class="studio-metric"><span>WITHDRAWN</span><strong data-stat="withdrawn"><c:out value="${stats.withdrawn}"/></strong></div></div><c:if test="${stats.demoTracks gt 0}"><p class="engagement-demo-note">Play and like totals include demo activity.</p></c:if><div class="studio-stats performance-metrics" aria-label="Audience statistics"><div class="studio-metric"><span>TOTAL PLAYS</span><strong data-stat="plays"><c:out value="${stats.plays}"/></strong></div><div class="studio-metric"><span>TOTAL LIKES</span><strong data-stat="likes"><c:out value="${stats.likes}"/></strong></div><div class="studio-metric"><span>FOLLOWERS</span><strong data-stat="followers"><c:out value="${stats.followers}"/></strong></div></div><p class="release-workflow">Submit → Admin review → Publish</p><c:if test="${empty tracks}"><p>No releases yet. Select Upload music to submit your first track.</p></c:if></c:if>
<c:forEach var="track" items="${tracks}"><c:if test="${empty editId or editId eq track.id}"><article class="studio-track">
<div class="studio-track-head"><div><b><c:out value="${track.title}"/></b><small><c:out value="${track.album}"/> · <c:out value="${track.genre}"/> · <c:out value="${track.duration_label}"/></small></div><span class="studio-status status-${track.review_status eq 'PENDING' ? 'pending' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'withdrawn' : track.review_status eq 'REJECTED' ? 'rejected' : track.is_active ? 'published' : 'hidden'}">${track.review_status eq 'PENDING' ? 'Pending review' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : track.review_status eq 'REJECTED' ? 'Rejected' : track.is_active ? 'Published' : 'Hidden'}</span></div>
<c:choose>
<c:when test="${track.review_status eq 'REJECTED' and track.review_note ne 'Withdrawn by artist'}"><div class="review-message rejected-message"><strong>Rejection reason from Admin</strong><p><c:out value="${empty track.review_note ? 'No reason was recorded for this older rejection.' : track.review_note}"/></p><small>Edit the track and resubmit it for another review.</small></div></c:when>
<c:when test="${track.review_status eq 'APPROVED' and not track.is_active}"><div class="review-message hidden-message"><strong>Hidden by Admin</strong><p><c:out value="${empty track.review_note ? 'This track is not visible to listeners until restored.' : track.review_note}"/></p></div></c:when>
<c:when test="${track.review_status eq 'REJECTED'}"><p class="review-message">Withdrawn by you. Edit and resubmit to publish again.</p></c:when>
<c:when test="${not empty track.review_note}"><div class="review-message"><strong>Admin feedback</strong><p><c:out value="${track.review_note}"/></p></div></c:when>
</c:choose>
<c:set var="previewUrl" value="${track.audio_url}"/><c:if test="${not empty track.audio_url and track.audio_url.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="previewUrl" value="${track.audio_url.concat('?portal=artist')}"/></c:if><audio controls preload="none" src="<c:out value='${previewUrl}'/>"></audio>
<c:choose><c:when test="${editId eq track.id}">
<section class="artist-track-editor"><p>Changing details or replacing media sends this track back to Pending review. It is hidden from listeners until approved.</p>
<form action="${pageContext.request.contextPath}/artist/upload-music" method="post" enctype="multipart/form-data" class="studio-form" data-pending-text="Resubmitting…">
<input type="hidden" name="action" value="edit"><input type="hidden" name="id" value="${track.id}"><input type="hidden" name="csrf" value="<c:out value='${artistDeleteCsrf}'/>">
<label>Title<input name="title" required maxlength="180" value="<c:out value='${track.title}'/>"></label><label>Album<input name="album" maxlength="180" value="<c:out value='${track.album}'/>"></label><label>Genre<input name="genre" maxlength="80" value="<c:out value='${track.genre}'/>"></label><label>Duration <output class="duration-readout" data-audio-duration data-default="<c:out value='${track.duration_label}'/>"><c:out value="${track.duration_label}"/></output><small>Automatically updated if you replace the MP3.</small></label>
<label class="studio-file">Replace audio (optional) · MP3 up to 30 MB<input type="file" name="audio" accept=".mp3,audio/mpeg" data-audio-input><small>Leave empty to keep the current recording.</small></label>
<label class="studio-file">Replace cover (optional) · JPG / PNG<input type="file" name="cover" accept="image/jpeg,image/png"><small>Leave empty to keep the existing artwork.</small></label>
<div class="catalog-actions"><button class="btn btn-primary">Save &amp; resubmit</button><a class="btn" href="${pageContext.request.contextPath}/artist/my-releases">Cancel</a></div>
</form></section></c:when><c:otherwise><a class="btn btn-light" href="${pageContext.request.contextPath}/artist/my-releases?edit=${track.id}">Edit track</a></c:otherwise></c:choose>
<c:if test="${empty editId}"><div class="artist-release-actions"><c:if test="${track.review_status ne 'REJECTED'}"><form style="margin:0" action="${pageContext.request.contextPath}/artist/my-releases" method="post" data-pending-text="Withdrawing…" data-confirm="Withdraw this track?"><input type="hidden" name="id" value="${track.id}"><input type="hidden" name="action" value="withdraw"><button class="studio-danger">Withdraw</button></form></c:if>
<form style="margin:0" action="${pageContext.request.contextPath}/artist/my-releases" method="post" data-pending-text="Deleting…" data-confirm="Permanently delete this track? It will also be removed from listener playlists, favorites and history."><input type="hidden" name="id" value="${track.id}"><input type="hidden" name="action" value="delete"><input type="hidden" name="csrf" value="<c:out value='${artistDeleteCsrf}'/>"><button type="submit" class="studio-danger">Delete track</button></form></div></c:if></article></c:if></c:forEach><c:if test="${empty editId}"><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></c:if></section></c:if>
<c:if test="${empty artistTab or artistTab eq 'upload'}">
<section id="upload" class="studio-panel"><div class="section-heading"><h2>Upload a <em>track</em></h2></div>
<form action="${pageContext.request.contextPath}/artist/upload-music" method="post" enctype="multipart/form-data" class="studio-form" data-pending-text="Uploading…">
<label>Track title<input name="title" maxlength="180" required placeholder="New single"></label>
<label>Album<input name="album" maxlength="180" placeholder="Single / album name"></label>
<label>Genre<input name="genre" maxlength="80" placeholder="Pop, Indie, Electronic"></label>
<label>Duration <output class="duration-readout" data-audio-duration data-default="Select an MP3 file">Select an MP3 file</output><small>Detected automatically from your recording.</small></label>
<label class="studio-file">Audio file · MP3 up to 30 MB<input type="file" name="audio" accept=".mp3,audio/mpeg" data-audio-input required></label>
<label class="studio-file">Cover · JPG / PNG up to 5 MB<input type="file" name="cover" accept="image/jpeg,image/png"></label>
<button type="submit" class="btn btn-primary">Submit for review →</button></form></section></c:if>
<c:if test="${empty artistTab or artistTab eq 'albums'}">
<section id="albums" class="studio-panel artist-albums"><h2>My albums</h2><c:if test="${empty albums}"><p>Enter an album name when uploading a track to create a collection.</p></c:if>
<c:forEach var="album" items="${albums}">
  <details class="artist-album" open>
    <summary class="artist-album-summary">
      <c:set var="albumCover" value="${empty album.cover ? pageContext.request.contextPath.concat('/assets/images/default-cover.svg') : album.cover}"/>
      <c:if test="${albumCover.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="albumCover" value="${albumCover.concat('?portal=artist')}"/></c:if>
      <img data-cover-image src="<c:out value='${albumCover}'/>" alt="">
      <span class="artist-album-name"><b><c:out value="${album.album}"/></b><small>${album.track_count} ${album.track_count eq 1 ? 'track' : 'tracks'}</small></span>
      <span class="album-chevron" aria-hidden="true">⌄</span>
    </summary>
    <div class="artist-album-body">
      <c:forEach var="track" items="${album.tracks}">
        <div class="artist-album-track">
          <div class="album-track-copy"><b><c:out value="${track.title}"/></b><small><c:out value="${track.genre}"/> · <c:out value="${track.duration_label}"/></small></div>
          <span class="studio-status status-${track.review_status eq 'PENDING' ? 'pending' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'withdrawn' : track.review_status eq 'REJECTED' ? 'rejected' : track.is_active ? 'published' : 'hidden'}">${track.review_status eq 'PENDING' ? 'Pending review' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : track.review_status eq 'REJECTED' ? 'Rejected' : track.is_active ? 'Published' : 'Hidden'}</span>
          <c:set var="previewUrl" value="${track.audio_url}"/><c:if test="${not empty track.audio_url and track.audio_url.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="previewUrl" value="${track.audio_url.concat('?portal=artist')}"/></c:if><audio controls preload="none" src="<c:out value='${previewUrl}'/>" aria-label="Preview <c:out value='${track.title}'/>"></audio>
          <a class="btn album-edit-track" href="${pageContext.request.contextPath}/artist/my-releases?edit=${track.id}">Edit track</a>
        </div>
      </c:forEach>
      <details class="album-rename"><summary>Rename album</summary>
        <form class="studio-review" data-pending-text="Saving album…" data-confirm="Rename this album and send its tracks back for review?" action="${pageContext.request.contextPath}/artist/my-albums" method="post">
          <input type="hidden" name="oldName" value="<c:out value='${album.album}'/>"><input name="newName" maxlength="180" required aria-label="New album name" value="<c:out value='${album.album}'/>"><button class="btn btn-primary" name="action" value="renameAlbum">Rename &amp; resubmit</button>
        </form>
      </details>
    </div>
  </details>
</c:forEach><%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %></section></c:if>
</main></div></body></html>