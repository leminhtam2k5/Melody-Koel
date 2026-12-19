<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="heading" value="${section eq 'accounts' ? 'Account management' : section eq 'genres' ? 'Genre management' : 'Track moderation'}"/>
<!doctype html>
<html lang="en" data-staff-ui><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading} — Melody</title>
<%@ include file="/WEB-INF/views/shared/SharedAppearance.jspf" %>
</head><body class="staff-page admin-page" data-stats-url="${pageContext.request.contextPath}/admin/catalog-management?format=stats">
<div class="app-shell"><%@ include file="/WEB-INF/views/admin/AdminSidebar.jspf" %>
<main class="main-content studio">
  <div class="studio-top"><h1>${heading}</h1></div>
  <c:if test="${param.notice eq 'approve'}"><p class="studio-notice" role="status">Track approved and published.</p></c:if>
  <c:if test="${param.notice eq 'reject'}"><p class="studio-notice" role="status">Track rejected. The reason was sent to the artist.</p></c:if>
  <c:if test="${param.notice eq 'genre'}"><p class="studio-notice" role="status">Genre updated.</p></c:if>
  <c:if test="${param.notice eq 'mergedGenre'}"><p class="studio-notice" role="status">Genres merged successfully.</p></c:if>
  <c:if test="${param.notice eq 'trackGenre'}"><p class="studio-notice" role="status">Track moved to the selected genre.</p></c:if>
  <c:if test="${param.notice eq 'lock'}"><p class="studio-notice" role="status">Account locked. The user will see the suspension reason when signing in.</p></c:if>
  <c:if test="${param.notice eq 'unlock'}"><p class="studio-notice" role="status">Account restored. The user can sign in again.</p></c:if>
  <c:choose>
    <c:when test="${section eq 'accounts'}">
      <section class="studio-panel studio-table" aria-label="Accounts">
<form class="studio-form catalog-page-filter" action="${pageContext.request.contextPath}/admin/accounts" method="get">
<label>Search accounts<input name="q" value="<c:out value='${param.q}'/>" placeholder="Name or email"></label>
<label>Role<select name="role"><option value="">All roles</option><option value="USER" ${param.role eq 'USER' ? 'selected' : ''}>Listener</option><option value="ARTIST" ${param.role eq 'ARTIST' ? 'selected' : ''}>Artist</option><option value="ADMIN" ${param.role eq 'ADMIN' ? 'selected' : ''}>Admin</option></select></label>
<button class="btn btn-primary" type="submit">Filter</button><a class="btn" href="${pageContext.request.contextPath}/admin/accounts">Clear</a></form>
<c:if test="${empty accounts}"><p>No matching accounts.</p></c:if>
        <table><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>
        <c:forEach var="account" items="${accounts}">
          <tr><td><b><c:out value="${account.username}"/></b><br><a class="text-link" href="${pageContext.request.contextPath}/admin/accounts?id=${account.id}">View details →</a></td><td><c:out value="${account.email}"/></td>
          <td><span class="studio-status"><c:out value="${account.role}"/></span></td>
          <td><span class="studio-status status-${account.is_enabled ? 'published' : 'rejected'}">${account.is_enabled ? 'Active' : 'Locked'}</span>
            <c:if test="${not account.is_enabled}"><div class="account-lock-reason"><b>Reason</b><p><c:out value="${empty account.lock_reason ? 'No reason was recorded.' : account.lock_reason}"/></p></div></c:if>
          </td><td>
          <c:if test="${account.role ne 'ADMIN'}">
            <c:choose><c:when test="${account.is_enabled}">
              <details class="account-lock-details"><summary class="studio-danger">Lock</summary>
                <form method="post" action="${pageContext.request.contextPath}/admin/accounts" class="account-lock-form" data-pending-text="Locking account…">
                  <input type="hidden" name="id" value="${account.id}">
                  <input type="hidden" name="csrf" value="<c:out value='${adminAccountsCsrf}'/>">
                  <label>Reason for suspension<textarea name="note" required maxlength="500" rows="3" placeholder="Explain why this account is being locked."></textarea></label>
                  <button class="studio-danger" name="action" value="lock">Confirm lock</button>
                </form>
              </details>
            </c:when><c:otherwise>
              <form method="post" action="${pageContext.request.contextPath}/admin/accounts" data-pending-text="Restoring account…" data-confirm="Unlock this account and allow it to sign in again?">
                <input type="hidden" name="id" value="${account.id}">
                <input type="hidden" name="csrf" value="<c:out value='${adminAccountsCsrf}'/>">
                <button class="btn btn-primary" name="action" value="unlock">Unlock</button>
              </form>
            </c:otherwise></c:choose>
          </c:if></td></tr>
        </c:forEach></tbody></table>
<%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %>
      </section>
    </c:when>
    <c:when test="${section eq 'genres'}">
      <section class="studio-panel genre-manager" aria-label="Genres">
        <p>Expand a genre to preview its tracks or organize the catalog.</p>
<c:if test="${not empty param.genre}"><a class="btn" href="${pageContext.request.contextPath}/admin/genres">All genres</a></c:if>
        <c:if test="${empty genres}"><p>No genres yet. Genres appear when artists submit tracks.</p></c:if>
        <c:forEach var="genre" items="${genres}">
          <details class="genre-group" ${not empty param.genre and param.genre eq genre.genre ? 'open' : ''}>
            <summary class="genre-summary">
              <span class="genre-symbol" aria-hidden="true">♫</span>
              <span class="genre-summary-copy"><b><c:out value="${empty genre.genre ? 'Uncategorized' : genre.genre}"/></b><small>${genre.track_count} ${genre.track_count eq 1 ? 'track' : 'tracks'}</small></span>
              <span class="genre-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div class="genre-body">
              <div class="genre-group-actions">
                <form class="genre-form" action="${pageContext.request.contextPath}/admin/genres" method="post" data-pending-text="Renaming…" data-confirm="Rename every track in this genre? If the new name already exists, the genres will merge.">
                  <input type="hidden" name="oldName" value="<c:out value='${genre.genre}'/>">
                  <input type="hidden" name="csrf" value="<c:out value='${adminGenreCsrf}'/>">
                  <label>Rename genre<input name="newName" maxlength="80" required placeholder="New genre name"></label>
                  <button class="btn btn-primary" name="action" value="renameGenre">Rename</button>
                </form>
                <c:if test="${namedGenreCount gt (empty genre.genre ? 0 : 1)}">
                  <form class="genre-form" action="${pageContext.request.contextPath}/admin/genres" method="post" data-pending-text="Merging…" data-confirm="Move all tracks into the selected genre? The original genre will disappear.">
                    <input type="hidden" name="oldName" value="<c:out value='${genre.genre}'/>">
                    <input type="hidden" name="csrf" value="<c:out value='${adminGenreCsrf}'/>">
                    <label>Merge into<select name="newName" required><option value="" disabled selected>Select a genre</option>
                      <c:forEach var="target" items="${genreChoices}"><c:if test="${not empty target.genre and target.genre ne genre.genre}"><option value="<c:out value='${target.genre}'/>"><c:out value="${target.genre}"/></option></c:if></c:forEach>
                    </select></label>
                    <button class="btn" name="action" value="mergeGenre">Merge</button>
                  </form>
                </c:if>
              </div>
              <c:forEach var="track" items="${genre.tracks}">
                <article class="genre-track">
                  <div class="genre-track-copy"><b><c:out value="${track.title}"/></b><small><c:out value="${track.artist}"/></small></div>
                  <span class="studio-status status-${track.review_status eq 'PENDING' ? 'pending' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'withdrawn' : track.review_status eq 'REJECTED' ? 'rejected' : track.is_active ? 'published' : 'hidden'}">${track.review_status eq 'PENDING' ? 'Pending review' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : track.review_status eq 'REJECTED' ? 'Rejected' : track.is_active ? 'Published' : 'Hidden'}</span>
                  <c:set var="previewUrl" value="${track.audio_url}"/><c:if test="${not empty track.audio_url and track.audio_url.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="previewUrl" value="${track.audio_url.concat('?portal=admin')}"/></c:if>
                  <audio controls preload="none" src="<c:out value='${previewUrl}'/>" aria-label="Preview <c:out value='${track.title}'/>"></audio>
                  <div class="genre-track-actions">
                    <c:if test="${namedGenreCount gt (empty genre.genre ? 0 : 1)}">
                      <form class="genre-form genre-move" action="${pageContext.request.contextPath}/admin/genres" method="post" data-pending-text="Moving…">
                        <input type="hidden" name="id" value="${track.id}">
                        <input type="hidden" name="csrf" value="<c:out value='${adminGenreCsrf}'/>">
                        <select name="newName" required aria-label="New genre for <c:out value='${track.title}'/>"><option value="" disabled selected>Change genre</option>
                          <c:forEach var="target" items="${genreChoices}"><c:if test="${not empty target.genre and target.genre ne genre.genre}"><option value="<c:out value='${target.genre}'/>"><c:out value="${target.genre}"/></option></c:if></c:forEach>
                        </select>
                        <button class="btn" type="submit" name="action" value="changeGenre" disabled>Move</button>
                      </form>
                    </c:if>
                    <a class="btn genre-edit" href="${pageContext.request.contextPath}/admin/catalog-management?edit=${track.id}">Edit track</a>
                  </div>
                </article>
              </c:forEach>
            </div>
          </details>
        </c:forEach>
<%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %>
</section>
</c:when>
<c:otherwise>
      <section class="studio-panel" aria-label="Track submissions">
        <div class="section-heading"><h2>Pending review <span class="count-pill" data-stat="pending" data-hide-zero ${stats.pending eq 0 ? "hidden" : ""}><c:out value="${stats.pending}"/></span></h2><div class="catalog-actions"><a class="btn ${not allReviews ? 'btn-primary' : ''}" href="${pageContext.request.contextPath}/admin/reviews">Pending only</a><a class="btn ${allReviews ? 'btn-primary' : ''}" href="${pageContext.request.contextPath}/admin/reviews?view=all">All submissions</a><a class="btn" href="${pageContext.request.contextPath}/admin/reviews${allReviews ? '?view=all' : ''}">Refresh</a></div></div>
        <p data-pending-empty ${stats.pending ne 0 ? "hidden" : ""}>No tracks are awaiting review.</p>
        <c:forEach var="track" items="${tracks}">
          <article class="studio-track">
            <div class="studio-track-head">
              <div><b><c:out value="${track.title}"/></b><small><c:out value="${track.artist}"/> · <c:out value="${track.genre}"/></small></div>
              <span class="studio-status status-${track.review_status eq 'PENDING' ? 'pending' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'withdrawn' : track.review_status eq 'REJECTED' ? 'rejected' : track.is_active ? 'published' : 'hidden'}">${track.review_status eq 'PENDING' ? 'Pending review' : track.review_status eq 'REJECTED' and track.review_note eq 'Withdrawn by artist' ? 'Withdrawn' : track.review_status eq 'REJECTED' ? 'Rejected' : track.is_active ? 'Published' : 'Hidden'}</span>
            </div>
            <c:set var="previewUrl" value="${track.audio_url}"/><c:if test="${not empty track.audio_url and track.audio_url.startsWith(pageContext.request.contextPath.concat('/media/'))}"><c:set var="previewUrl" value="${track.audio_url.concat('?portal=admin')}"/></c:if><audio controls preload="none" src="<c:out value='${previewUrl}'/>" aria-label="Preview track"></audio>
            <c:choose><c:when test="${track.review_status eq 'PENDING'}">
            <form action="${pageContext.request.contextPath}/admin/reviews" method="post" class="review-decision" data-pending-text="Saving review…">
              <input type="hidden" name="id" value="${track.id}">
              <label>Message to artist <small>Required for rejection; optional for approval.</small>
              <textarea name="note" maxlength="500" rows="3" required placeholder="Explain what needs to be corrected (e.g. invalid audio or incomplete information)."></textarea></label>
              <div class="catalog-actions"><button class="btn btn-primary" name="action" value="approve" formnovalidate>Approve &amp; publish</button>
              <button class="studio-danger" name="action" value="reject">Reject track</button></div>
            </form>
            </c:when><c:otherwise><c:if test="${not empty track.review_note}"><div class="review-message"><strong>Review note</strong><p><c:out value="${track.review_note}"/></p></div></c:if></c:otherwise></c:choose>
          </article>
        </c:forEach>
<%@ include file="/WEB-INF/views/shared/SharedPagination.jspf" %>
</section>
</c:otherwise>
  </c:choose>
</main></div></body></html>
