# Melody — Java nâng cao

## Kiến trúc
Browser → Servlet (Controller) → DAO → MySQL (XAMPP).
Servlet dùng request.getParameter()/getPart() nhận dữ liệu; DAO dùng PreparedStatement; request.setAttribute() và forward() truyền dữ liệu sang JSP. POST thành công dùng sendRedirect() để tránh gửi lại form.

## Ba vai trò
- USER: nghe nhạc, tìm kiếm, albums/genres, favorites, playlist, recently played.
- ARTIST: quản lý bài của chính mình, upload MP3/ảnh, sửa thông tin, rút bài, album.
- ADMIN: quản lý catalog, duyệt/từ chối bài, khóa/mở tài khoản, chuẩn hóa thể loại.
- Form đăng ký chỉ cho USER hoặc ARTIST. Không thể tự đăng ký ADMIN.

## Servlet và đường dẫn
| Servlet | Route | Nghiệp vụ |
|---|---|---|
| SharedAuthServlet | /auth/*, /user/login, /artist/login, /admin/login và các route register/logout tương ứng | GET login/register; POST xác thực, đăng ký, tạo session, chuyển theo role |
| ClientHomeServlet | /home, /track?id=ID, /artist-profile?id=ID | Trang chủ, chi tiết bài và trang nghệ sĩ; lấy bài đã duyệt và đang hoạt động |
| ClientSearchServlet | /search | Tìm kiếm hoặc lọc album/thể loại |
| ClientBrowseServlet | /browse | Nhóm bài đã duyệt theo album/thể loại |
| ClientLibraryServlet | /library/*, /profile, /settings, /stats | Favorites, CRUD playlist, lịch sử nghe, hồ sơ/cài đặt/thống kê |
| ArtistStudioServlet | /artist/my-releases, /artist/my-albums, /artist/my-releases?edit=ID | GET danh sách bài/album của ca sĩ; POST sửa, rút bài, đổi tên album |
| ArtistUploadServlet | /artist/upload-music | GET hiển thị form; POST @MultipartConfig, kiểm tra file, lưu file, tạo bài PENDING |
| SharedMediaServlet | /media/* | Đọc file âm thanh/ảnh, kiểm tra quyền, HTTP Range cho tua nhạc |
| AdminCatalogServlet | /admin/catalog-management, /admin/catalog-management?edit=ID | Quản trị catalog |
| AdminReviewServlet | /admin/reviews, /admin/genres, /admin/accounts, /admin/workflow | Duyệt/từ chối, khóa tài khoản, đổi tên thể loại |

## Luồng demo
1. Đăng ký Artist, vào Artist Studio. Upload MP3 do mình sở hữu, đặt tên, album, thể loại.
2. Bài mới PENDING và is_active=0, không xuất hiện phía client.
3. Admin vào Reviews & users, nghe thử, Approve (APPROVED và is_active=1) hoặc Reject.
4. Client tìm bài đã duyệt, phát nhạc, thêm favorite/playlist; history được lưu khi play.
5. Ca sĩ sửa bài đã duyệt thì chuyển về PENDING. Artist không sửa bài của Artist khác (WHERE id=? AND uploader_id=?).
6. Admin khóa tài khoản; kiểm tra trạng thái trong AccountFilter và UserDAO.

## Database
melody_koel_db: users, songs, playlists, playlist_songs, favorites, listening_history.
Album/genre là metadata trong songs, không tách bảng riêng để project dễ giải thích.
Các bảng liên kết người nghe và bài hát bằng khóa ngoại; uploader_id là ID ca sĩ tải bài.
Mật khẩu lưu dạng PBKDF2 + salt. Session authUSER / authARTIST / authADMIN lưu đối tượng User riêng theo role, filter bảo vệ route.
File upload lưu ngoài thư mục WAR, mặc định %USERPROFILE%\MelodyKoel-media; đường dẫn lưu trong database.

## Chạy project
Bật MySQL ở XAMPP; chạy Start-Melody.bat (import SQL tương thích MariaDB, build Maven, deploy Tomcat).
Open-Melody-NetBeans.bat để mở IDE. Website http://localhost:8080/MelodyKoel/.
Admin demo: admin@melody.local (mật khẩu demo có trong README/SQL gốc).
Không dùng mật khẩu demo trong production. Các bài Creative Commons có nhạc gốc; một số bản ghi cũ là demo.

## Câu hỏi vấn đáp
- doGet khác doPost: GET lấy/trình bày dữ liệu, POST gửi dữ liệu và thay đổi trạng thái.
- forward khác redirect: forward giữ request/attributes, redirect yêu cầu browser gửi request mới.
- Filter kiểm tra quyền trước khi Servlet chạy. Không chỉ ẩn nút bằng JSP.
- DAO tách SQL khỏi xử lý HTTP; PreparedStatement tránh ghép trực tiếp tham số vào câu SQL.
- Multipart upload: nhận Part, xác thực định dạng/kích thước, đặt tên UUID, ghi file và tạo bản ghi.
- HTTP 403 là không đủ quyền, 404 là tài nguyên không tồn tại/không được phép xem, 206 là trả một đoạn file.
- Khi thầy hỏi vì sao dùng PENDING: kiểm soát nội dung trước khi xuất bản, thể hiện nghiệp vụ giữa 3 role.

## Checklist cần kiểm thử trực tiếp
- Artist register/login, upload MP3/ảnh, sửa và rút bài.
- Admin login, duyệt/từ chối, khóa/mở tài khoản, chỉnh thể loại.
- Client register/login, tìm bài đã duyệt, nghe nhạc/tua, favorite, CRUD playlist, history.
- USER không vào được /admin hoặc /artist; Artist không sửa được bài ca sĩ khác.
- Build thành công không đồng nghĩa tất cả nghiệp vụ đã được kiểm thử.


## Cấu trúc source mới (17/12/2026)
- Servlet: src/main/java/com/melody/controller/{client,artist,admin,shared}; Java dùng tên Client..., Artist..., Admin..., Shared....
- JSP/JSPF: src/main/webapp/WEB-INF/views/{client,artist,admin,shared}. JSP nằm trong WEB-INF vì phải thông qua Servlet, không mở trực tiếp từ trình duyệt.
- Giữ các Servlet dùng chung (xác thực, media, profile staff) trong shared để không nhân đôi xử lý; role vẫn được xác định theo route và session.
- ClientLegacyLogin.jsp và ClientLegacyRegister.jsp được giữ để tham khảo, không phải view đang dùng của SharedAuthServlet.

| URL demo | Servlet | JSP |
|---|---|---|
| /home hoặc /user | ClientHomeServlet | client/ClientHome.jsp |
| /artist-profile?id=ID | ClientHomeServlet | client/ClientArtist.jsp |
| /track?id=ID | ClientHomeServlet | client/ClientTrack.jsp |
| /browse | ClientBrowseServlet | client/ClientBrowse.jsp |
| /search?q=Pop | ClientSearchServlet | client/ClientSearch.jsp |
| /search?album=A&artist=B | ClientSearchServlet | client/ClientSearch.jsp |
| /library/playlist?id=ID | ClientLibraryServlet | client/ClientLibrary.jsp |
| /profile, /stats, /settings | ClientLibraryServlet | client/ClientAccount.jsp |
| /artist/upload-music | ArtistUploadServlet (GET và POST) | artist/ArtistStudio.jsp |
| /artist/my-releases hoặc /artist/my-releases?edit=ID | ArtistStudioServlet | artist/ArtistStudio.jsp |
| /artist/my-albums | ArtistStudioServlet | artist/ArtistStudio.jsp |
| /admin/catalog-management hoặc /admin/catalog-management?edit=ID | AdminCatalogServlet | admin/AdminCatalog.jsp |
| /admin/reviews, /admin/genres, /admin/accounts | AdminReviewServlet | admin/AdminReview.jsp |
| /artist/profile, /admin/profile | SharedStaffAccountServlet | shared/SharedStaffAccount.jsp |

URL cũ /admin, /artist và /artist?tab=... tự redirect về đường dẫn mới. Sau khi login, Admin → /admin/catalog-management, Artist → /artist/my-releases, Listener → /home. Không thêm Servlet.

ID là giá trị thực tế trong DB, không cố định. Ở /artist-profile?id=ID, ID là users.id của ca sĩ, không phải songs.id. Khi đổi ID không thuộc user/artist, server phải từ chối thay vì lộ dữ liệu.

### Mở source khi giảng viên hỏi JSP
- ClientHome.jsp: tiêu đề, thẻ bài hát, vòng lặp c:forEach và c:out.
- ClientSearch.jsp: kết quả tìm kiếm theo request attribute songs.
- ClientLibrary.jsp: danh sách playlist, link có id, form POST playlistId/songId.
- ArtistStudio.jsp: tab, form upload, form edit/delete, hidden action/id/csrf.
- AdminCatalog.jsp: link edit, form action update/hide/unhide/purge.
- AdminReview.jsp: form action/id/note tương ứng Approve, Reject, Lock hoặc Rename.

### Build an toàn
Dùng Build-Defense.bat hoặc Clean and Build từ NetBeans để tạo WAR mới. Sau đổi package/tên Servlet, không copy chồng class lẻ lên bản cũ: Tomcat có thể gặp hai @WebServlet mapping trùng. Các script Deploy-* cũ được lưu vào legacy-deploy-pre-refactor và vô hiệu hóa. Phải full redeploy WAR, giữ database/media hiện tại.


## Top Charts
- Home: `/home` → ClientHomeServlet → SongDAO.topCharts(10) → ClientHome.jsp.
- View Top 30: `/charts` → ClientHomeServlet → SongDAO.topCharts(30) → ClientCharts.jsp (cùng ClientChartList.jspf).
- DAO sắp xếp theo tổng lượt nghe giảm dần, nếu bằng nhau dùng ID giảm dần, chỉ lấy bài đã duyệt và đang hoạt động.
- Số demo nằm riêng ở songs.demo_play_count, songs.demo_like_count; dữ liệu thật play_count và favorites không bị thay đổi. Giao diện cộng số mẫu với số thật và có ghi chú demo.
