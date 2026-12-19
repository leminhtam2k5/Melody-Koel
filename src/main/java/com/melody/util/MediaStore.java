package com.melody.util;
import java.nio.file.*;
public final class MediaStore {
    private MediaStore() {}
    public static Path directory() throws java.io.IOException {
        Path root=Path.of(System.getenv().getOrDefault("MELODY_MEDIA_DIR",Path.of(System.getProperty("user.home"),"MelodyKoel-media").toString()));
        return Files.createDirectories(root);
    }
}
