import { HttpClient, HttpEvent } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FichierVideo, FilmAdminDetail, SousTitre } from '../models/admin-film.model';
import { Qualite } from '../models/qualite.model';
import { EpisodeEdition, SaisonEdition } from '../models/serie.model';

/**
 * API du back-office des séries (saisons, épisodes et leurs fichiers), réservée aux administrateurs.
 * Chaque appel renvoie la fiche complète de la série, saisons comprises.
 */
@Injectable({
	providedIn: 'root',
})
export class AdminSerieService {
	private readonly http = inject(HttpClient);

	private url(filmId: number): string {
		return `/ws/admin/film/${filmId}`;
	}

	ajouterSaison(filmId: number, saison: SaisonEdition): Observable<FilmAdminDetail> {
		return this.http.post<FilmAdminDetail>(`${this.url(filmId)}/saisons`, saison);
	}

	modifierSaison(filmId: number, saisonId: number, saison: SaisonEdition): Observable<FilmAdminDetail> {
		return this.http.put<FilmAdminDetail>(`${this.url(filmId)}/saisons/${saisonId}`, saison);
	}

	supprimerSaison(filmId: number, saisonId: number): Observable<FilmAdminDetail> {
		return this.http.delete<FilmAdminDetail>(`${this.url(filmId)}/saisons/${saisonId}`);
	}

	ajouterEpisode(filmId: number, saisonId: number, episode: EpisodeEdition): Observable<FilmAdminDetail> {
		return this.http.post<FilmAdminDetail>(`${this.url(filmId)}/saisons/${saisonId}/episodes`, episode);
	}

	modifierEpisode(filmId: number, episodeId: number, episode: EpisodeEdition): Observable<FilmAdminDetail> {
		return this.http.put<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}`, episode);
	}

	/** Déplace l'épisode à la position donnée dans sa saison (1 = premier). */
	deplacerEpisode(filmId: number, episodeId: number, position: number): Observable<FilmAdminDetail> {
		return this.http.post<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/deplacer`, null, {
			params: { position },
		});
	}

	supprimerEpisode(filmId: number, episodeId: number): Observable<FilmAdminDetail> {
		return this.http.delete<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}`);
	}

	envoyerVignette(filmId: number, episodeId: number, fichier: File): Observable<FilmAdminDetail> {
		const formulaire = new FormData();
		formulaire.append('fichier', fichier);
		return this.http.post<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/vignette`, formulaire);
	}

	remplacerVideos(filmId: number, episodeId: number, lignes: FichierVideo[]): Observable<FilmAdminDetail> {
		return this.http.put<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/videos`, lignes);
	}

	/** Envoie un MP4 pour une qualité ; émet la progression puis la fiche. Se désabonner annule l'envoi. */
	envoyerVideo(filmId: number, episodeId: number, qualite: Qualite, fichier: File): Observable<HttpEvent<FilmAdminDetail>> {
		return this.http.put<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/videos/${qualite}/fichier`, fichier, {
			headers: { 'Content-Type': 'application/octet-stream' },
			reportProgress: true,
			observe: 'events',
		});
	}

	remplacerSousTitres(filmId: number, episodeId: number, lignes: SousTitre[]): Observable<FilmAdminDetail> {
		return this.http.put<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/sous-titres`, lignes);
	}

	envoyerSousTitre(filmId: number, episodeId: number, langue: string, libelle: string, fichier: File): Observable<FilmAdminDetail> {
		const formulaire = new FormData();
		formulaire.append('langue', langue);
		formulaire.append('libelle', libelle);
		formulaire.append('fichier', fichier);
		return this.http.post<FilmAdminDetail>(`${this.url(filmId)}/episodes/${episodeId}/sous-titres/fichier`, formulaire);
	}
}
