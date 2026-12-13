-- Retrait des sous-titres de démonstration (développement uniquement) ajoutés par V0.0.2_03 : leur texte
-- (« Bienvenue sur NGOMA… ») ne correspondait pas aux dialogues et s'affichait par-dessus les vidéos.
-- Seuls restent les sous-titres réels, téléversés depuis le back-office pour chaque film.
DELETE FROM sous_titre
WHERE fichier_vtt_url LIKE '%/assets/sous-titres/demo-%.vtt';
