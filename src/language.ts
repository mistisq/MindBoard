import { useEffect, useState } from "react";
export type Language = "en" | "es" | "fr";
const messages: Record<string, Record<Exclude<Language, "en">, string>> = {
  Menu: { es: "Menú", fr: "Menu" },
  "Piece style": { es: "Estilo de piezas", fr: "Style des pièces" },
  Classic: { es: "Clásico", fr: "Classique" },
  Ivory: { es: "Marfil", fr: "Ivoire" },
  Lagoon: { es: "Laguna", fr: "Lagon" },
  "Back to board": { es: "Volver al tablero", fr: "Retour à l’échiquier" },
  Language: {
    es: "Idioma",
    fr: "Langue",
  },
  Play: {
    es: "Jugar",
    fr: "Jouer",
  },
  Puzzles: {
    es: "Retos",
    fr: "Défis",
  },
  Lessons: {
    es: "Lecciones",
    fr: "Leçons",
  },
  Review: {
    es: "Análisis",
    fr: "Analyse",
  },
  Settings: {
    es: "Ajustes",
    fr: "Réglages",
  },
  Close: {
    es: "Cerrar",
    fr: "Fermer",
  },
  Mute: {
    es: "Silenciar",
    fr: "Couper le son",
  },
  "Enable sound": {
    es: "Activar sonido",
    fr: "Activer le son",
  },
  "Sound on": {
    es: "Sonido activado",
    fr: "Son activé",
  },
  "Sound off": {
    es: "Sonido desactivado",
    fr: "Son désactivé",
  },
  Difficulty: {
    es: "Dificultad",
    fr: "Difficulté",
  },
  "Opponent difficulty": {
    es: "Nivel del rival",
    fr: "Niveau adverse",
  },
  "Analysis depth": {
    es: "Profundidad del análisis",
    fr: "Profondeur d’analyse",
  },
  "Stockfish runs locally. Ratings are estimates. Only submitted questions send the position to a configured coach.":
    {
      es: "Stockfish se ejecuta en tu dispositivo. Los niveles son estimaciones. La posición solo se envía al entrenador configurado cuando envías una pregunta.",
      fr: "Stockfish fonctionne sur votre appareil. Les niveaux sont estimés. La position est transmise au coach configuré uniquement lorsque vous envoyez une question.",
    },
  You: {
    es: "Tú",
    fr: "Vous",
  },
  "Practice partner": {
    es: "Rival",
    fr: "Partenaire",
  },
  white: {
    es: "blancas",
    fr: "blancs",
  },
  black: {
    es: "negras",
    fr: "noirs",
  },
  White: {
    es: "Blancas",
    fr: "Blancs",
  },
  Black: {
    es: "Negras",
    fr: "Noirs",
  },
  "Take back": {
    es: "Deshacer",
    fr: "Annuler le coup",
  },
  "Flip board": {
    es: "Girar tablero",
    fr: "Retourner l’échiquier",
  },
  "White evaluation": {
    es: "Evaluación de las blancas",
    fr: "Évaluation des Blancs",
  },
  "Evaluation from White’s perspective": {
    es: "Evaluación desde el punto de vista de las blancas",
    fr: "Évaluation du point de vue des Blancs",
  },
  "New game": {
    es: "Nueva partida",
    fr: "Nouvelle partie",
  },
  "Review game": {
    es: "Analizar partida",
    fr: "Analyser la partie",
  },
  "Choose your side. Starting replaces this match.": {
    es: "Elige tu color. Al empezar se sustituirá esta partida.",
    fr: "Choisissez votre couleur. La nouvelle partie remplacera celle en cours.",
  },
  "Your turn": {
    es: "Tu turno",
    fr: "À vous",
  },
  "Thinking…": {
    es: "Pensando…",
    fr: "Réflexion…",
  },
  "In check": {
    es: "Jaque",
    fr: "Échec",
  },
  Draw: {
    es: "Tablas",
    fr: "Nulle",
  },
  "Checkmate · Black wins": {
    es: "Mate · Ganan las negras",
    fr: "Mat · Les Noirs gagnent",
  },
  "Checkmate · White wins": {
    es: "Mate · Ganan las blancas",
    fr: "Mat · Les Blancs gagnent",
  },
  Result: {
    es: "Resultado",
    fr: "Résultat",
  },
  Move: {
    es: "Jugada",
    fr: "Coup",
  },
  Completed: {
    es: "Completado",
    fr: "Terminé",
  },
  "Best line": {
    es: "Mejor línea",
    fr: "Meilleure suite",
  },
  "Move history": {
    es: "Historial",
    fr: "Historique",
  },
  "Moves will appear here": {
    es: "Aquí aparecerán las jugadas",
    fr: "Les coups apparaîtront ici",
  },
  Start: {
    es: "Inicio",
    fr: "Début",
  },
  End: {
    es: "Fin",
    fr: "Fin",
  },
  Previous: {
    es: "Anterior",
    fr: "Précédent",
  },
  Next: {
    es: "Siguiente",
    fr: "Suivant",
  },
  Retry: {
    es: "Reintentar",
    fr: "Réessayer",
  },
  "Import / Export": {
    es: "Importar / Exportar",
    fr: "Importer / Exporter",
  },
  "Export FEN": {
    es: "Exportar FEN",
    fr: "Exporter FEN",
  },
  "Export PGN": {
    es: "Exportar PGN",
    fr: "Exporter PGN",
  },
  "PGN or FEN": {
    es: "PGN o FEN",
    fr: "PGN ou FEN",
  },
  "Paste PGN or FEN": {
    es: "Pega PGN o FEN",
    fr: "Coller le PGN ou la FEN",
  },
  Import: {
    es: "Importar",
    fr: "Importer",
  },
  "Export the displayed position or paste a game below. Import replaces the current match and you play the side to move.":
    {
      es: "Exporta la posición o pega una partida abajo. Al importar se sustituirá la partida actual y jugarás con el color al que le toque mover.",
      fr: "Exportez la position ou collez une partie ci-dessous. L’import remplacera la partie en cours et vous jouerez le camp au trait.",
    },
  "Invalid PGN or FEN. Check the position and moves.": {
    es: "PGN o FEN no válido. Revisa la posición y las jugadas.",
    fr: "PGN ou FEN invalide. Vérifiez la position et les coups.",
  },
  pawn: {
    es: "peón",
    fr: "pion",
  },
  knight: {
    es: "caballo",
    fr: "cavalier",
  },
  bishop: {
    es: "alfil",
    fr: "fou",
  },
  rook: {
    es: "torre",
    fr: "tour",
  },
  queen: {
    es: "dama",
    fr: "dame",
  },
  king: {
    es: "rey",
    fr: "roi",
  },
  "Promote pawn": {
    es: "Coronar peón",
    fr: "Promouvoir le pion",
  },
  Cancel: {
    es: "Cancelar",
    fr: "Annuler",
  },
  Beginner: {
    es: "Principiante",
    fr: "Débutant",
  },
  Intermediate: {
    es: "Intermedio",
    fr: "Intermédiaire",
  },
  Advanced: {
    es: "Avanzado",
    fr: "Avancé",
  },
  Expert: {
    es: "Experto",
    fr: "Expert",
  },
  Master: {
    es: "Maestro",
    fr: "Maître",
  },
  Curious: {
    es: "Curioso",
    fr: "Curieux",
  },
  Adventurous: {
    es: "Aventurero",
    fr: "Audacieux",
  },
  Balanced: {
    es: "Equilibrado",
    fr: "Équilibré",
  },
  Precise: {
    es: "Preciso",
    fr: "Précis",
  },
  Relentless: {
    es: "Implacable",
    fr: "Implacable",
  },
  Brilliant: {
    es: "Brillante",
    fr: "Brillant",
  },
  Great: {
    es: "Excelente",
    fr: "Excellent",
  },
  Best: {
    es: "Óptima",
    fr: "Optimal",
  },
  Good: {
    es: "Buena",
    fr: "Bon",
  },
  Inaccuracy: {
    es: "Imprecisión",
    fr: "Imprécision",
  },
  Mistake: {
    es: "Error",
    fr: "Erreur",
  },
  Blunder: {
    es: "Error grave",
    fr: "Gaffe",
  },
  "AI Coach": {
    es: "Entrenador IA",
    fr: "Coach IA",
  },
  "Coach Feedback": {
    es: "Consejos del entrenador",
    fr: "Conseils du coach",
  },
  "Get a hint": {
    es: "Pedir pista",
    fr: "Indice",
  },
  "Next hint": {
    es: "Otra pista",
    fr: "Indice suivant",
  },
  "Explain move": {
    es: "Explicar jugada",
    fr: "Expliquer le coup",
  },
  "Ask your coach…": {
    es: "Pregunta al entrenador…",
    fr: "Interrogez le coach…",
  },
  "Send question": {
    es: "Enviar pregunta",
    fr: "Envoyer la question",
  },
  "Retry move": {
    es: "Reintentar jugada",
    fr: "Rejouer",
  },
  "Play on": {
    es: "Continuar",
    fr: "Continuer",
  },
  "Analyzing the position…": {
    es: "Analizando la posición…",
    fr: "Analyse de la position…",
  },
  "Play a game or import a PGN to review key moments.": {
    es: "Juega o importa un PGN para analizar los momentos clave.",
    fr: "Jouez ou importez un PGN pour analyser les moments clés.",
  },
  "Ask for a hint or try a move on the board.": {
    es: "Pide una pista o prueba una jugada en el tablero.",
    fr: "Demandez un indice ou jouez un coup sur l’échiquier.",
  },
  "Game over. Review the turning points and find improvements.": {
    es: "Partida terminada. Revisa los momentos clave para mejorar.",
    fr: "Partie terminée. Revoyez les moments clés pour progresser.",
  },
  "Let’s see how MistiChess responds.": {
    es: "Veamos cómo responde MistiChess.",
    fr: "Voyons la réponse de MistiChess.",
  },
  "Use a hint to plan your next move, or explore why the last move works.": {
    es: "Pide una pista para planear tu próxima jugada o descubre por qué funciona la anterior.",
    fr: "Demandez un indice pour préparer votre prochain coup ou découvrez pourquoi le dernier fonctionne.",
  },
  "Welcome! I’m your AI chess coach. I’ll help you understand each move and improve your game.":
    {
      es: "¡Hola! Soy tu entrenador de ajedrez con IA. Te ayudaré a entender cada jugada y a mejorar tu juego.",
      fr: "Bienvenue ! Je suis votre coach IA d’échecs. Je vous aiderai à comprendre chaque coup et à progresser.",
    },
  Exercise: {
    es: "Ejercicio",
    fr: "Exercice",
  },
  Step: {
    es: "Paso",
    fr: "Étape",
  },
  of: {
    es: "de",
    fr: "sur",
  },
  "Well played!": {
    es: "¡Bien jugado!",
    fr: "Bien joué !",
  },
  "Next puzzle": {
    es: "Siguiente reto",
    fr: "Défi suivant",
  },
  "Next lesson": {
    es: "Siguiente lección",
    fr: "Leçon suivante",
  },
  "Find the shortest forced mate.": {
    es: "Encuentra el mate forzado más corto.",
    fr: "Trouvez le mat forcé le plus court.",
  },
  "Game review": {
    es: "Análisis de partida",
    fr: "Analyse de la partie",
  },
  "Turning points": {
    es: "Momentos clave",
    fr: "Moments clés",
  },
  "Retry analysis": {
    es: "Repetir análisis",
    fr: "Relancer l’analyse",
  },
  Reset: {
    es: "Restablecer",
    fr: "Réinitialiser",
  },
  Accuracy: {
    es: "Precisión",
    fr: "Précision",
  },
  "Top moves · side to move": {
    es: "Mejores jugadas del bando al turno",
    fr: "Meilleurs coups du camp au trait",
  },
  "Mate swing": {
    es: "Cambio de mate",
    fr: "Bascule de mat",
  },
  "cp lost": {
    es: "cp perdidos",
    fr: "cp perdus",
  },
  "Win chance lost": {
    es: "Probabilidad de victoria perdida",
    fr: "Perte de chances de gagner",
  },
  "Opponent unavailable.": {
    es: "Rival no disponible.",
    fr: "Adversaire indisponible.",
  },
  "Could not analyze this position. Please retry.": {
    es: "No se pudo analizar la posición. Inténtalo de nuevo.",
    fr: "Analyse impossible. Réessayez.",
  },
  "Could not verify this move. Try again.": {
    es: "No se pudo verificar la jugada. Inténtalo de nuevo.",
    fr: "Vérification impossible. Réessayez.",
  },
  "That move is a blunder.": {
    es: "Esa jugada es un error grave.",
    fr: "Ce coup est une gaffe.",
  },
  "Your opponent can play": {
    es: "Tu rival puede jugar",
    fr: "Votre adversaire peut jouer",
  },
  Try: {
    es: "Prueba",
    fr: "Essayez",
  },
  "The move played allows": {
    es: "La jugada permite",
    fr: "Le coup joué permet",
  },
  "Start with the largest swings below. Select a move to see the position before it.":
    {
      es: "Empieza por los mayores cambios de evaluación. Elige una jugada para ver la posición anterior.",
      fr: "Commencez par les plus grands écarts. Sélectionnez un coup pour voir la position précédente.",
    },
  "No major swings found in this quick review.": {
    es: "No se detectaron grandes cambios en este análisis rápido.",
    fr: "Aucun écart important dans cette analyse rapide.",
  },
  "Which passed pawn is closest to promotion?": {
    es: "¿Qué peón pasado está más cerca de coronar?",
    fr: "Quel pion passé est le plus proche de la promotion ?",
  },
  "The enemy king has very little room. Look for mate in one.": {
    es: "El rey rival tiene poco espacio. Busca mate en una.",
    fr: "Le roi adverse est à l’étroit. Cherchez un mat en un coup.",
  },
  "Look for a forcing check. What else could you attack at the same time?": {
    es: "Busca un jaque. ¿Qué más puedes atacar al mismo tiempo?",
    fr: "Cherchez un échec. Que pouvez-vous attaquer en même temps ?",
  },
  "Check which enemy pieces you can take safely.": {
    es: "Busca piezas rivales que puedas capturar sin riesgo.",
    fr: "Quelles pièces adverses pouvez-vous prendre sans risque ?",
  },
  "Think about king safety and activating a rook.": {
    es: "Piensa en proteger al rey y activar una torre.",
    fr: "Pensez à protéger le roi et à activer une tour.",
  },
  "Look for a piece lined up with a more valuable target behind it.": {
    es: "Busca una pieza con otra más valiosa detrás en la misma línea.",
    fr: "Cherchez une pièce alignée avec une cible de plus grande valeur derrière elle.",
  },
  "Look for a way to strengthen your control of the center.": {
    es: "Busca cómo reforzar tu control del centro.",
    fr: "Comment renforcer votre contrôle du centre ?",
  },
  "Look for a way to improve your position on the queenside.": {
    es: "Busca cómo mejorar tu posición en el flanco de dama.",
    fr: "Cherchez à améliorer votre position à l’aile dame.",
  },
  "Look for a way to improve your position on the kingside.": {
    es: "Busca cómo mejorar tu posición en el flanco de rey.",
    fr: "Cherchez à améliorer votre position à l’aile roi.",
  },
  Consider: {
    es: "Considera esta pieza",
    fr: "Pensez à cette pièce",
  },
  on: {
    es: "en",
    fr: "en",
  },
  Line: {
    es: "Línea",
    fr: "Suite",
  },
  "You found the target move.": {
    es: "Encontraste la jugada correcta.",
    fr: "Vous avez trouvé le bon coup.",
  },
  "misses the exercise goal.": {
    es: "no cumple el objetivo.",
    fr: "ne répond pas à l’objectif.",
  },
  "Try again.": {
    es: "Inténtalo de nuevo.",
    fr: "Réessayez.",
  },
  "Black can play": {
    es: "Las negras pueden jugar",
    fr: "Les Noirs peuvent jouer",
  },
  "The game is over.": {
    es: "La partida ha terminado.",
    fr: "La partie est terminée.",
  },
  "Coach is offline. Showing local analysis.": {
    es: "Entrenador sin conexión. Se muestra el análisis local.",
    fr: "Coach hors ligne. Voici l’analyse locale.",
  },
  endgame: {
    es: "final",
    fr: "finale",
  },
  fork: {
    es: "ataque doble",
    fr: "fourchette",
  },
  "discovered attack": {
    es: "ataque a la descubierta",
    fr: "attaque à la découverte",
  },
  pin: {
    es: "clavada",
    fr: "clouage",
  },
  skewer: {
    es: "enfilada",
    fr: "enfilade",
  },
  hanging: {
    es: "pieza en peligro en",
    fr: "pièce en prise en",
  },
  undefended: {
    es: "pieza sin defensa en",
    fr: "pièce sans défense en",
  },
  "exposed king": {
    es: "rey expuesto",
    fr: "roi exposé",
  },
  "king still in the center": {
    es: "rey aún en el centro",
    fr: "roi encore au centre",
  },
  "center control": {
    es: "control del centro",
    fr: "contrôle du centre",
  },
  "back-rank check": {
    es: "jaque en la última fila",
    fr: "échec sur la dernière rangée",
  },
  "missed forced mate": {
    es: "mate forzado omitido",
    fr: "mat forcé manqué",
  },
  "missed capture": {
    es: "captura omitida",
    fr: "prise manquée",
  },
  "back-rank threat": {
    es: "amenaza en la última fila",
    fr: "menace sur la dernière rangée",
  },
  "allows mate": {
    es: "permite mate con",
    fr: "permet le mat par",
  },
  "delivers checkmate": {
    es: "da mate",
    fr: "donne mat",
  },
  "sets up a skewer so a valuable target can be exposed": {
    es: "prepara una enfilada para exponer una pieza valiosa",
    fr: "prépare une enfilade pour exposer une pièce de valeur",
  },
  "pins a piece in front of a more valuable target": {
    es: "clava una pieza delante de otra más valiosa",
    fr: "cloue une pièce devant une cible de plus grande valeur",
  },
  "uncovers an attack from another piece": {
    es: "descubre el ataque de otra pieza",
    fr: "découvre une attaque d’une autre pièce",
  },
  "attacks two or more pieces at once": {
    es: "ataca varias piezas a la vez",
    fr: "attaque plusieurs pièces à la fois",
  },
  "activates the king in the endgame": {
    es: "activa el rey en el final",
    fr: "active le roi en finale",
  },
  "shelters the king and activates a rook": {
    es: "protege al rey y activa una torre",
    fr: "protège le roi et active une tour",
  },
  "promotes a pawn": {
    es: "corona un peón",
    fr: "assure la promotion d’un pion",
  },
  "forces a response to check": {
    es: "obliga a responder al jaque",
    fr: "force une réponse à l’échec",
  },
  "claims central space": {
    es: "gana espacio en el centro",
    fr: "gagne de l’espace au centre",
  },
  "repositions the king": {
    es: "reubica al rey",
    fr: "repositionne le roi",
  },
  "adds pressure on": {
    es: "aumenta la presión sobre",
    fr: "augmente la pression sur",
  },
  "develops the knight off the back rank": {
    es: "desarrolla el caballo",
    fr: "développe le cavalier",
  },
  "develops the bishop off the back rank": {
    es: "desarrolla el alfil",
    fr: "développe le fou",
  },
  capture: {
    es: "captura",
    fr: "prise",
  },
  "with check": {
    es: "con jaque",
    fr: "avec échec",
  },
  and: {
    es: "y",
    fr: "et",
  },
  "Royal fork": {
    es: "Doble real",
    fr: "Fourchette royale",
  },
  "Check the king and attack the queen at once.": {
    es: "Da jaque y ataca la dama a la vez.",
    fr: "Donnez échec et attaquez la dame en même temps.",
  },
  "The king has moved. Collect the other target.": {
    es: "El rey se ha movido. Captura el otro objetivo.",
    fr: "Le roi a bougé. Prenez l’autre cible.",
  },
  "A checking fork buys time because Black must answer the check first.": {
    es: "El doble con jaque gana tiempo porque las negras deben responder al jaque.",
    fr: "La fourchette avec échec gagne du temps car les Noirs doivent parer l’échec.",
  },
  "Absolute pin": {
    es: "Clavada absoluta",
    fr: "Clouage absolu",
  },
  "Line up a bishop with the knight and king.": {
    es: "Alinea un alfil con el caballo y el rey.",
    fr: "Alignez un fou avec le cavalier et le roi.",
  },
  "The knight cannot leave c6 because that would expose its king.": {
    es: "El caballo no puede dejar c6 porque expondría a su rey.",
    fr: "Le cavalier ne peut quitter c6 sans exposer son roi.",
  },
  "Rook skewer": {
    es: "Enfilada de torre",
    fr: "Enfilade de tour",
  },
  "Check along the rank occupied by the queen.": {
    es: "Da jaque por la fila de la dama.",
    fr: "Donnez échec sur la rangée de la dame.",
  },
  "Follow the open rank to take the queen.": {
    es: "Captura la dama por la fila abierta.",
    fr: "Prenez la dame sur la rangée ouverte.",
  },
  "Checking the king forces it to uncover the queen.": {
    es: "El jaque obliga al rey a dejar expuesta la dama.",
    fr: "L’échec oblige le roi à découvrir la dame.",
  },
  "Discovered attack": {
    es: "Ataque a la descubierta",
    fr: "Attaque à la découverte",
  },
  "Move the knight to check the king and uncover the rook.": {
    es: "Da jaque con el caballo para abrir paso a la torre.",
    fr: "Donnez échec avec le cavalier pour dégager la tour.",
  },
  "Take the exposed queen.": {
    es: "Captura la dama expuesta.",
    fr: "Prenez la dame exposée.",
  },
  "Moving the knight clears the e-file for the rook.": {
    es: "Al mover el caballo, la torre tiene libre la columna e.",
    fr: "Le déplacement du cavalier libère la colonne e pour la tour.",
  },
  "Kingside castling": { es: "Enroque corto", fr: "Petit roque" },
  "Move your king two squares toward the h1 rook.": {
    es: "Mueve el rey dos casillas hacia la torre de h1.",
    fr: "Avancez le roi de deux cases vers la tour h1.",
  },
  "The king shelters behind three pawns and the rook enters play on f1.": {
    es: "El rey queda detrás de tres peones y la torre entra en juego en f1.",
    fr: "Le roi se protège derrière trois pions et la tour entre en jeu en f1.",
  },
  "En passant": { es: "Captura al paso", fr: "Prise en passant" },
  "Black just played d7–d5. Capture as if the pawn had stopped on d6.": {
    es: "Las negras acaban de jugar d7–d5. Captura como si el peón se hubiera detenido en d6.",
    fr: "Les Noirs viennent de jouer d7–d5. Capturez comme si le pion s’était arrêté en d6.",
  },
  "En passant is available only on the very next move after the double advance.":
    {
      es: "Solo puedes capturar al paso justo después del avance doble.",
      fr: "La prise en passant doit suivre immédiatement la double avancée.",
    },
  "Knight promotion": {
    es: "Promoción a caballo",
    fr: "Promotion en cavalier",
  },
  "Promote with check and attack the queen on a7 at the same time.": {
    es: "Corona con jaque y ataca a la vez la dama de a7.",
    fr: "Faites une promotion avec échec en attaquant aussi la dame en a7.",
  },
  "Complete the fork by taking the queen.": {
    es: "Completa el doble ataque capturando la dama.",
    fr: "Terminez la fourchette en prenant la dame.",
  },
  "Only a knight on c8 attacks both e7 and a7.": {
    es: "Solo un caballo en c8 ataca a la vez e7 y a7.",
    fr: "Seul un cavalier en c8 attaque à la fois e7 et a7.",
  },
  "Scotch Game": { es: "Apertura escocesa", fr: "Partie écossaise" },
  "Claim the center with e4.": {
    es: "Ocupa el centro con e4.",
    fr: "Occupez le centre avec e4.",
  },
  "Challenge e5 with a two-square push of your d-pawn.": {
    es: "Ataca e5 avanzando dos casillas el peón de d.",
    fr: "Contestez e5 en avançant le pion d de deux cases.",
  },
  "Recapture on d4 with your knight.": {
    es: "Recupera en d4 con tu caballo.",
    fr: "Reprenez en d4 avec le cavalier.",
  },
  "Your knight occupies the center and both bishops have open diagonals.": {
    es: "Tu caballo ocupa el centro y ambos alfiles tienen diagonales abiertas.",
    fr: "Votre cavalier occupe le centre et les deux fous ont des diagonales ouvertes.",
  },
  "Kingside fianchetto": { es: "Fianchetto de rey", fr: "Fianchetto côté roi" },
  "Control e5 by developing the g1 knight toward the center.": {
    es: "Controla e5 desarrollando el caballo de g1 hacia el centro.",
    fr: "Contrôlez e5 en développant le cavalier g1 vers le centre.",
  },
  "Make room for the bishop by moving the g-pawn one square.": {
    es: "Abre paso al alfil avanzando el peón de g una casilla.",
    fr: "Faites place au fou en avançant le pion g d’une case.",
  },
  "Place your bishop on the long diagonal from g2 to a8.": {
    es: "Coloca el alfil en la gran diagonal de g2 a a8.",
    fr: "Placez le fou sur la grande diagonale de g2 à a8.",
  },
  "Once the knight leaves f3, the bishop will put pressure on d5.": {
    es: "Cuando el caballo deje f3, el alfil presionará d5.",
    fr: "Lorsque le cavalier quittera f3, le fou fera pression sur d5.",
  },
  "Italian Game": {
    es: "Apertura italiana",
    fr: "Partie italienne",
  },
  "Occupy the center with your king’s pawn. Advance it two squares.": {
    es: "Ocupa el centro avanzando dos casillas el peón de rey.",
    fr: "Occupez le centre en avançant le pion du roi de deux cases.",
  },
  "Develop your kingside knight to attack e5.": {
    es: "Desarrolla el caballo de rey para atacar e5.",
    fr: "Développez le cavalier du roi pour attaquer e5.",
  },
  "Develop your bishop toward the vulnerable f7 pawn.": {
    es: "Desarrolla el alfil hacia el peón vulnerable de f7.",
    fr: "Développez le fou vers le pion vulnérable en f7.",
  },
  "Both minor pieces are active and the path to kingside castling is clear.": {
    es: "Ambas piezas menores están activas y el camino para el enroque corto está libre.",
    fr: "Les deux pièces mineures sont actives et la voie du petit roque est libre.",
  },
  "Queen’s Gambit": {
    es: "Gambito de dama",
    fr: "Gambit dame",
  },
  "Advance the queen’s pawn two squares.": {
    es: "Avanza dos casillas el peón de dama.",
    fr: "Avancez le pion de la dame de deux cases.",
  },
  "Offer the c-pawn to challenge Black’s central pawn.": {
    es: "Ofrece el peón c para atacar el peón central negro.",
    fr: "Offrez le pion c pour attaquer le pion central noir.",
  },
  "Develop the queenside knight toward d5.": {
    es: "Desarrolla el caballo de dama hacia d5.",
    fr: "Développez le cavalier de la dame vers d5.",
  },
  "Pressure on d5 makes it harder for Black to hold the center.": {
    es: "La presión sobre d5 dificulta el control del centro a las negras.",
    fr: "La pression sur d5 complique le contrôle du centre pour les Noirs.",
  },
  "Pawn endgame": {
    es: "Final de peones",
    fr: "Finale de pions",
  },
  "Promote your passed pawn to the most powerful piece.": {
    es: "Corona tu peón pasado y elige la pieza más poderosa.",
    fr: "Transformez votre pion passé en la pièce la plus puissante.",
  },
  "Check along the g-file from the fourth rank to bring the queen closer.": {
    es: "Da jaque por la columna g desde la cuarta fila para acercar la dama.",
    fr: "Rapprochez la dame en donnant échec sur la colonne g depuis la quatrième rangée.",
  },
  "Checking from g4 gains time against the h-pawn’s promotion threat.": {
    es: "El jaque desde g4 gana tiempo ante la amenaza de coronación del peón h.",
    fr: "L’échec depuis g4 gagne du temps face à la menace de promotion du pion h.",
  },
  "Mate in 1 · Back rank": {
    es: "Mate en 1 · Pasillo",
    fr: "Mat en 1 · Couloir",
  },
  "Find a check the king cannot escape.": {
    es: "Busca un jaque del que el rey no pueda escapar.",
    fr: "Trouvez un échec imparable.",
  },
  "The pawns block every escape from the back rank.": {
    es: "Los peones bloquean todas las salidas del rey.",
    fr: "Les pions bloquent toutes les sorties du roi.",
  },
  "Mate in 2 · Rook endgame": {
    es: "Mate en 2 · Final de torre",
    fr: "Mat en 2 · Finale de tour",
  },
  "Use the king to take away the g-file.": {
    es: "Usa el rey para controlar la columna g.",
    fr: "Contrôlez la colonne g avec le roi.",
  },
  "Deliver mate along the edge.": {
    es: "Da mate en el borde del tablero.",
    fr: "Donnez mat au bord de l’échiquier.",
  },
  "The king covers the escape squares while the rook checks.": {
    es: "El rey cubre las casillas de escape mientras la torre da jaque.",
    fr: "Le roi couvre les cases de fuite pendant que la tour donne échec.",
  },
  "Mate in 3 · Rook endgame": {
    es: "Mate en 3 · Final de torre",
    fr: "Mat en 3 · Finale de tour",
  },
  "Approach the corner on the diagonal.": {
    es: "Acércate a la esquina por la diagonal.",
    fr: "Approchez du coin par la diagonale.",
  },
  "Cut off the h-file.": {
    es: "Corta la columna h.",
    fr: "Coupez la colonne h.",
  },
  "Finish on the eighth rank.": {
    es: "Remata en la octava fila.",
    fr: "Terminez sur la huitième rangée.",
  },
  "Restricting the king before checking keeps it on the edge.": {
    es: "Limitar al rey antes de dar jaque lo mantiene en el borde.",
    fr: "Limiter le roi avant l’échec le maintient au bord.",
  },
};

export function useLanguage() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved =
        localStorage.getItem("mistichess.language") ??
        localStorage.getItem("mindboard.language");
      if (saved === "es" || saved === "fr") return saved;
    } catch {
      /* Storage may be disabled. */
    }
    return "en";
  });
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem("mistichess.language", language);
    } catch {
      /* The setting still works for this session. */
    }
  }, [language]);
  const t = (key: string) =>
    language === "en" ? key : (messages[key]?.[language] ?? key);
  return { language, setLanguage, t };
}
