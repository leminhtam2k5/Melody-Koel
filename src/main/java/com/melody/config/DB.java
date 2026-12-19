package com.melody.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/** Opens connections to the XAMPP MySQL database. */
public final class DB {
    private static final String URL = System.getenv().getOrDefault(
        "MELODY_DB_URL",
        "jdbc:mysql://localhost:3306/melody_koel_db?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true"
    );
    private static final String USER = System.getenv().getOrDefault("MELODY_DB_USER", "root");
    private static final String PASSWORD = System.getenv().getOrDefault("MELODY_DB_PASSWORD", "");

    private DB() {}

    public static Connection getConnection() throws SQLException {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException ex) {
            throw new SQLException("MySQL Connector/J is missing from the project.", ex);
        }
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}