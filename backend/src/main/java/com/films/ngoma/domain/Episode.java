package com.films.ngoma.domain;

import com.films.ngoma.domain.Film.SousTitreSaisi;
import com.films.ngoma.domain.Film.VideoSaisie;
import com.films.ngoma.enums.Qualite;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Épisode d'une saison : il porte ses propres vidéos (une par qualité) et sous-titres (un par langue).
 */
@Entity
@Access(AccessType.FIELD)
@Table(name = Episode.TABLE_NAME)
public class Episode extends AbstractEntity {

	public static final String TABLE_NAME = "episode";
	public static final String TABLE_ID = TABLE_NAME + ID;
	public static final String TABLE_SEQ = TABLE_ID + SEQ;

	@Id
	@SequenceGenerator(name = TABLE_SEQ, sequenceName = TABLE_SEQ, allocationSize = 50)
	@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = TABLE_SEQ)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "saison_id")
	private Saison saison;

	private int numero;
	private String titre;
	private String synopsis;

	@Column(name = "duree_minutes")
	private Integer dureeMinutes;

	@Column(name = "vignette_url")
	private String vignetteUrl;

	private boolean gratuit;

	@OneToMany(mappedBy = "episode", cascade = CascadeType.ALL, orphanRemoval = true)
	@BatchSize(size = 50)
	private List<FichierVideo> videos = new ArrayList<>();

	@OneToMany(mappedBy = "episode", cascade = CascadeType.ALL, orphanRemoval = true)
	@BatchSize(size = 50)
	private List<SousTitre> sousTitres = new ArrayList<>();

	protected Episode() {
	}

	Episode(Saison saison, int numero, InformationsEpisode informations) {
		this.saison = saison;
		this.numero = numero;
		modifier(informations);
	}

	public void modifier(InformationsEpisode informations) {
		this.titre = informations.titre().trim();
		this.synopsis = Medias.vide(informations.synopsis());
		this.dureeMinutes = informations.dureeMinutes();
		this.gratuit = informations.gratuit();
	}

	public void changerVignette(String url) {
		this.vignetteUrl = Medias.vide(url);
	}

	/** Visible sans pass : la série entière est gratuite, ou cet épisode est offert. */
	public boolean estAccessibleSansPass() {
		return gratuit || saison.getFilm().isGratuit();
	}

	public boolean aUneVideo() {
		return !videos.isEmpty();
	}

	// ------------------------------------------------------------------ vidéos et sous-titres

	public void remplacerVideos(Map<Qualite, VideoSaisie> parQualite) {
		Medias.remplacerVideos(videos, parQualite, this::nouvelleVideo);
	}

	public void definirVideo(Qualite qualite, String chemin, Long tailleOctets) {
		Medias.definirVideo(videos, qualite, new VideoSaisie(chemin, tailleOctets), this::nouvelleVideo);
	}

	public void remplacerSousTitres(List<SousTitreSaisi> saisis) {
		Medias.remplacerSousTitres(sousTitres, saisis, this::nouveauSousTitre);
	}

	public void definirSousTitre(String langue, String libelle, String fichierVttUrl) {
		Medias.definirSousTitre(sousTitres, new SousTitreSaisi(langue, libelle, fichierVttUrl), this::nouveauSousTitre);
	}

	private FichierVideo nouvelleVideo(Qualite qualite, VideoSaisie saisie) {
		return FichierVideo.pourEpisode(this, qualite, saisie.cheminHls(), saisie.tailleOctets());
	}

	private SousTitre nouveauSousTitre(SousTitreSaisi saisi) {
		return SousTitre.pourEpisode(this, saisi.langue(), saisi.libelle(), saisi.fichierVttUrl());
	}

	void changerNumero(int numero) {
		this.numero = numero;
	}

	/** « S1 É3 », pour le lecteur et la reprise de lecture. */
	public String code() {
		return "S" + saison.getNumero() + " É" + numero;
	}

	@Override
	public Long getId() {
		return id;
	}

	public Saison getSaison() {
		return saison;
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

	public Integer getDureeMinutes() {
		return dureeMinutes;
	}

	public String getVignetteUrl() {
		return vignetteUrl;
	}

	public boolean isGratuit() {
		return gratuit;
	}

	public List<FichierVideo> getVideos() {
		return Collections.unmodifiableList(videos);
	}

	public List<SousTitre> getSousTitres() {
		return Collections.unmodifiableList(sousTitres);
	}
}
