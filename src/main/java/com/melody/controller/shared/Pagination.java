package com.melody.controller.shared;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Shared server-side pagination for the current catalog and library lists. */
public final class Pagination {
    private Pagination() {}

    public static <T> void apply(HttpServletRequest req, String attribute, List<T> items, int pageSize) {
        int total = items.size();
        int pages = Math.max(1, (total + pageSize - 1) / pageSize);
        int page = 1;
        try { page = Integer.parseInt(req.getParameter("page")); }
        catch (NumberFormatException ignored) {}
        page = Math.max(1, Math.min(page, pages));
        int start = (page - 1) * pageSize;
        int end = Math.min(start + pageSize, total);
        req.setAttribute(attribute, items.subList(start, end));
        req.setAttribute("pagerTotal", total);
        req.setAttribute("pagerPage", page);
        req.setAttribute("pagerPages", pages);
        req.setAttribute("pagerFrom", total == 0 ? 0 : start + 1);
        req.setAttribute("pagerTo", end);
        req.setAttribute("pagerPrev", url(req, Math.max(1, page - 1)));
        req.setAttribute("pagerNext", url(req, Math.min(pages, page + 1)));
        var links = new ArrayList<Map<String, Object>>();
        for (int n = 1; n <= pages; n++) {
            if (pages <= 10 || n == 1 || n == pages || Math.abs(n - page) <= 2)
                links.add(Map.of("number", n, "url", url(req, n)));
        }
        req.setAttribute("pagerLinks", links);
    }

    public static boolean contains(Object value, String query) {
        return query == null || query.isBlank() || (value != null &&
            value.toString().toLowerCase(Locale.ROOT).contains(query.trim().toLowerCase(Locale.ROOT)));
    }

    public static boolean equalsFilter(Object value, String query) {
        return query == null || query.isBlank() || (value != null && value.toString().equalsIgnoreCase(query.trim()));
    }

    private static String url(HttpServletRequest req, int page) {
        String path = req.getContextPath() + req.getServletPath() +
            (req.getPathInfo() == null ? "" : req.getPathInfo());
        StringBuilder url = new StringBuilder(path).append('?');
        // Keep filters / identity, not transient notices, action or format parameters.
        for (String key : List.of("q", "genre", "album", "artist", "id", "view", "artists", "role", "status", "sort")) {
            String value = req.getParameter(key);
            if (value != null && !value.isBlank())
                url.append(key).append('=').append(URLEncoder.encode(value, StandardCharsets.UTF_8)).append('&');
        }
        return url.append("page=").append(page).toString();
    }
}
