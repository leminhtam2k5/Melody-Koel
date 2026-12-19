package com.melody.util;

import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** PBKDF2 password hashing using only the Java standard library. */
public final class PasswordUtil {
    private static final int ITERATIONS = 120_000;
    private static final int KEY_LENGTH = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordUtil() {}

    public static String newSalt() {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return HexFormat.of().formatHex(salt);
    }

    public static String hash(String password, String saltHex) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(),
            HexFormat.of().parseHex(saltHex), ITERATIONS, KEY_LENGTH);
        try {
            byte[] result = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();
            return HexFormat.of().formatHex(result);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash password.", ex);
        } finally {
            spec.clearPassword();
        }
    }

    public static boolean verify(String password, String saltHex, String expectedHash) {
        return hash(password, saltHex).equalsIgnoreCase(expectedHash);
    }
}