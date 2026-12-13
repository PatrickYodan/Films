import { Qualite } from './qualite.model';
import { EpisodeLecture } from './serie.model';

export interface PisteSousTitre {
	langue: string;
	libelle: string;
	url: string;
}

/** Autorisation de lecture renvoyée par POST /ws/lecture/{slug} (voir LectureDto). */
export interface Lecture {
	urlHls: string;
	/** Qualité effectivement servie (plafonnée par le pass). */
	qualite: Qualite;
	qualitesDisponibles: Qualite[];
	sousTitres: PisteSousTitre[];
	/** HLS : manifeste .m3u8 lu avec hls.js ; MP4 : fichier lu directement par le navigateur. */
	format: 'HLS' | 'MP4';
	/** Épisode lu (série), null pour un film. */
	episode?: EpisodeLecture | null;
	/** Épisode suivant lisible, null pour un film ou après le dernier épisode. */
	suivant?: EpisodeLecture | null;
}
