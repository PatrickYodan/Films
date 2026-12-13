package com.films.ngoma.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Position de lecture d'un spectateur : une ligne par film, ou par épisode pour une série
 * (unicité sur utilisateur, film et épisode, voir la migration V0.0.2_04). Accès en SQL : la table n'a pas d'identifiant.
 */
@Repository
public class VisionnageRepository {

	private final JdbcTemplate jdbc;

	public VisionnageRepository(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** Dernière position connue (la plus récente, tous épisodes confondus pour une série). */
	public record Position(Long episodeId, int positionSecondes, boolean termine, LocalDateTime majLe) {
	}

	/** Crée ou met à jour la position. */
	public void enregistrer(Long utilisateurId, Long filmId, Long episodeId, int positionSecondes, boolean termine) {
		jdbc.update("""
				insert into visionnage (utilisateur_id, film_id, episode_id, position_secondes, termine, maj_le)
				values (?, ?, ?, ?, ?, clock_timestamp())
				on conflict (utilisateur_id, film_id, coalesce(episode_id, 0))
				do update set position_secondes = excluded.position_secondes, termine = excluded.termine, maj_le = clock_timestamp()
				""", utilisateurId, filmId, episodeId, positionSecondes, termine);
	}

	public Optional<Position> dernier(Long utilisateurId, Long filmId) {
		return jdbc.query("""
				select episode_id, position_secondes, termine, maj_le from visionnage
				where utilisateur_id = ? and film_id = ?
				order by maj_le desc limit 1
				""", (rs, i) -> new Position(
				rs.getObject("episode_id", Long.class),
				rs.getInt("position_secondes"),
				rs.getBoolean("termine"),
				rs.getObject("maj_le", Timestamp.class).toLocalDateTime()), utilisateurId, filmId).stream().findFirst();
	}

	/** Position dans un épisode précis (ou dans le film si {@code episodeId} est null). */
	public Optional<Position> position(Long utilisateurId, Long filmId, Long episodeId) {
		return jdbc.query("""
				select episode_id, position_secondes, termine, maj_le from visionnage
				where utilisateur_id = ? and film_id = ? and coalesce(episode_id, 0) = coalesce(?, 0)
				""", (rs, i) -> new Position(
				rs.getObject("episode_id", Long.class),
				rs.getInt("position_secondes"),
				rs.getBoolean("termine"),
				rs.getObject("maj_le", Timestamp.class).toLocalDateTime()), utilisateurId, filmId, episodeId).stream().findFirst();
	}
}
