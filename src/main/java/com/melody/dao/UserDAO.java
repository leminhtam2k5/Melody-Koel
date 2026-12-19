package com.melody.dao;

import com.melody.config.DB;
import com.melody.model.User;
import com.melody.util.PasswordUtil;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class UserDAO {
    // Return account status only after verifying the provided password.
    public record LoginResult(User user, boolean enabled, String lockReason) {}
    public LoginResult authenticate(String email, String password) throws SQLException {
        String sql = "SELECT id, username, email, password_hash, password_salt, role, is_enabled, lock_reason FROM users WHERE email = ?";
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, email.trim().toLowerCase());
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return null;
                if (!PasswordUtil.verify(password, rs.getString("password_salt"), rs.getString("password_hash"))) return null;
                User user = new User(rs.getLong("id"), rs.getString("username"), rs.getString("email"), rs.getString("role"));
                return new LoginResult(user, rs.getBoolean("is_enabled"), rs.getString("lock_reason"));
            }
        }
    }

    public User updateListener(long id,String name,String current,String next) throws SQLException {
        return updateProfile(id,"USER",name,current,next);
    }

    public User updateProfile(long id,String role,String name,String current,String next) throws SQLException {
        if(!java.util.Set.of("USER","ARTIST","ADMIN").contains(role)) return null;
        boolean changePassword=next!=null&&!next.isEmpty();
        try(Connection c=DB.getConnection()) {
            c.setAutoCommit(false);
            try {
                String email;
                try(PreparedStatement p=c.prepareStatement("SELECT email,password_hash,password_salt FROM users WHERE id=? AND role=? AND is_enabled=1 FOR UPDATE")) {
                    p.setLong(1,id);p.setString(2,role);
                    try(ResultSet r=p.executeQuery()) {
                        if(!r.next() || (changePassword && (current==null || !PasswordUtil.verify(current,r.getString("password_salt"),r.getString("password_hash"))))) {
                            c.rollback();return null;
                        }
                        email=r.getString("email");
                    }
                }
                String sql=changePassword?"UPDATE users SET username=?,password_hash=?,password_salt=? WHERE id=?":"UPDATE users SET username=? WHERE id=?";
                try(PreparedStatement p=c.prepareStatement(sql)) {
                    p.setString(1,name);
                    if(changePassword) {
                        String salt=PasswordUtil.newSalt();
                        p.setString(2,PasswordUtil.hash(next,salt));p.setString(3,salt);p.setLong(4,id);
                    } else p.setLong(2,id);
                    p.executeUpdate();
                }
                c.commit();
                return new User(id,name,email,role);
            } catch(SQLException|RuntimeException ex) { c.rollback();throw ex; }
        }
    }

    public void register(String username, String email, String password, String role) throws SQLException {
        String salt = PasswordUtil.newSalt();
        String hash = PasswordUtil.hash(password, salt);
        String sql = "INSERT INTO users(username,email,password_hash,password_salt,role) VALUES(?,?,?,?,?)";
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, username.trim());
            ps.setString(2, email.trim().toLowerCase());
            ps.setString(3, hash);
            ps.setString(4, salt);
            ps.setString(5, "ARTIST".equals(role) ? "ARTIST" : "USER");
            ps.executeUpdate();
        }
    }
}