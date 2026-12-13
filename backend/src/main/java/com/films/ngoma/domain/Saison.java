package com.films.ngoma.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Saison d'une série. Les numéros des saisons d'une série, comme ceux des épisodes d'une saison,
 * se suivent toujours à partir de 1 : ils sont recalculés après chaque suppression ou déplacement.
 */
@Entity
@Access(AccessType.FIELD)
@Table(name = Saison.TABLE_NAME)
public class Saison extends AbstractEntity {

	public static final String TABLE_NAME = "saison";
	public static final String TABLE_ID = TABLE_NAME + ID;
	public static final String TABLE_SEQ = TABLE_ID + SEQ;

	@Id
	@SequenceGenerator(name = TABLE_SEQ, sequenceName = TABLE_SEQ, allocationSize = 50)
	@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = TABLE_SEQ)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "film_id")
	private Film film;

	private int numero;
	private String titre;
	private String synopsis;
	private Integer annee;

	@OneToMany(mappedBy = "saison", cascade = CascadeType.ALL, orphanRemoval = true)
	@BatchSize(size = 50)
	@OrderBy("numero ASC")
	private List<Episode> episodes = new ArrayList<>();

	protected Saison() {
	}

	Saison(Film film, int numero, InformationsSaison informations) {
		this.film = film;
		this.numero = numero;
		modifier(informations);
	}

	public void modifier(InformationsSaison informations) {
		this.titre = Medias.vide(informations.titre());
		this.synopsis = Medias.vide(informations.synopsis());
		this.annee = informations.annee();
	}

	/** Ajoute un épisode à la fin de la saison (numéro suivant). */
	public Episode ajouterEpisode(InformationsEpisode informations) {
		Episode episode = new Episode(this, episodes.size() + 1, informations);
		episodes.add(episode);
		return episode;
	}

	/** Supprime l'épisode (avec ses vidéos et sous-titres) et renumérote les suivants. */
	public void retirerEpisode(Episode episode) {
		if (episodes.remove(episode)) {
			renumeroter();
		}
	}

	/**
	 * Déplace un épisode à la position donnée (1 = premier), les autres se décalent.
	 */
	public void deplacerEpisode(Episode episode, int position) {
		if (!episodes.remove(episode)) {
			throw new IllegalArgumentException("Cet épisode n'appartient pas à la saison " + numero);
		}
		episodes.add(Math.max(0, Math.min(position - 1, episodes.size())), episode);
		renumeroter();
	}

	/** Vrai si au moins un épisode a une vidéo (condition de publication d'une série). */
	public boolean aUnEpisodeLisible() {
		return episodes.stream().anyMatch(Episode::aUneVideo);
	}

	void changerNumero(int numero) {
		this.numero = numero;
	}

	private void renumeroter() {
		for (int i = 0; i < episodes.size(); i++) {
			episodes.get(i).changerNumero(i + 1);
		}
	}

	/** « Saison 2 » ou « Saison 2 · Le retour ». */
	public String libelle() {
		return titre == null ? "Saison " + numero : "Saison " + numero + " · " + titre;
	}

	@Override
	public Long getId() {
		return id;
	}

	public Film getFilm() {
		return film;
	}

	public int getNumero() {
		return numero;
	}

	public String getTitre() {
		return titre;
	}

	public String getSynopsis() {
		return synopsis;
	}

	public Integer getAnnee() {
		return annee;
	}

	public List<Episode> getEpisodes() {
		return Collections.unmodifiableList(episodes);
	}
}
