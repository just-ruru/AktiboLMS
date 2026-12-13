package com.aktibolms.backend.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Normalizes sequence numbers across lesson content blocks and quizzes in one transaction, using deterministic ordering to resolve collisions.
 */
@Component
public class ActivitySequenceSchemaMigration implements ApplicationRunner {
    private static final String TABLE_NAME = "lesson_content_blocks";
    private static final String LEGACY_INDEX_NAME = "uk_content_module_sequence";

    private final DataSource dataSource;

    public ActivitySequenceSchemaMigration(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData metadata = connection.getMetaData();
            if (hasLegacyIndex(metadata, connection)) {
                String database = metadata.getDatabaseProductName().toLowerCase();
                String dropIndex = database.contains("mysql") || database.contains("mariadb")
                        ? "ALTER TABLE " + TABLE_NAME + " DROP INDEX " + LEGACY_INDEX_NAME
                        : "ALTER TABLE " + TABLE_NAME + " DROP CONSTRAINT " + LEGACY_INDEX_NAME;
                try (var statement = connection.createStatement()) {
                    statement.executeUpdate(dropIndex);
                }
            }

            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                normalizeLessonSequences(connection);
                connection.commit();
            } catch (SQLException cause) {
                connection.rollback();
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        }
    }

    private void normalizeLessonSequences(Connection connection) throws SQLException {
        List<Long> lessonIds = new ArrayList<>();
        try (var statement = connection.createStatement();
             ResultSet lessons = statement.executeQuery(
                     "SELECT lesson_id FROM lesson_content_blocks WHERE lesson_id IS NOT NULL "
                             + "UNION SELECT lesson_id FROM quizzes WHERE lesson_id IS NOT NULL")) {
            while (lessons.next()) {
                lessonIds.add(lessons.getLong("lesson_id"));
            }
        }

        for (Long lessonId : lessonIds) {
            List<ActivitySequence> activities = new ArrayList<>();
            String query = "SELECT 'lesson_content_blocks' AS table_name, id, sequence_order "
                    + "FROM lesson_content_blocks WHERE lesson_id = ? "
                    + "UNION ALL SELECT 'quizzes' AS table_name, id, sequence_order "
                    + "FROM quizzes WHERE lesson_id = ?";
            try (PreparedStatement statement = connection.prepareStatement(query)) {
                statement.setLong(1, lessonId);
                statement.setLong(2, lessonId);
                try (ResultSet rows = statement.executeQuery()) {
                    while (rows.next()) {
                        int sequenceOrder = rows.getInt("sequence_order");
                        if (rows.wasNull()) {
                            sequenceOrder = 0;
                        }
                        activities.add(new ActivitySequence(
                                rows.getString("table_name"), rows.getLong("id"), sequenceOrder));
                    }
                }
            }

            activities.sort(Comparator.comparingInt(ActivitySequence::sequenceOrder)
                    .thenComparing(ActivitySequence::tableName)
                    .thenComparingLong(ActivitySequence::id));
            boolean alreadyNormalized = true;
            for (int index = 0; index < activities.size(); index++) {
                if (activities.get(index).sequenceOrder() != index + 1) {
                    alreadyNormalized = false;
                    break;
                }
            }
            if (alreadyNormalized) {
                continue;
            }

            int temporarySequence = activities.stream()
                    .mapToInt(ActivitySequence::sequenceOrder)
                    .max()
                    .orElse(0) + activities.size() + 1;
            for (int index = 0; index < activities.size(); index++) {
                updateSequence(connection, activities.get(index), temporarySequence + index);
            }
            for (int index = 0; index < activities.size(); index++) {
                updateSequence(connection, activities.get(index), index + 1);
            }
        }
    }

    private void updateSequence(Connection connection, ActivitySequence activity, int sequenceOrder)
            throws SQLException {
        String query = "UPDATE " + activity.tableName() + " SET sequence_order = ? WHERE id = ?";
        try (PreparedStatement statement = connection.prepareStatement(query)) {
            statement.setInt(1, sequenceOrder);
            statement.setLong(2, activity.id());
            statement.executeUpdate();
        }
    }

    private boolean hasLegacyIndex(DatabaseMetaData metadata, Connection connection) throws SQLException {
        String database = metadata.getDatabaseProductName().toLowerCase();
        String schema = database.contains("mysql") || database.contains("mariadb")
                ? null
                : connection.getSchema();
        try (ResultSet indexes = metadata.getIndexInfo(
                connection.getCatalog(), schema, TABLE_NAME, true, false)) {
            while (indexes.next()) {
                String indexName = indexes.getString("INDEX_NAME");
                if (LEGACY_INDEX_NAME.equalsIgnoreCase(indexName)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Identifies an activity and its sequence position while normalizing lesson ordering. */
    private record ActivitySequence(String tableName, long id, int sequenceOrder) {}
}
