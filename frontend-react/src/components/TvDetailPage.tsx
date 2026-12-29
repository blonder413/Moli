import { useState, useEffect } from "react";
import axios from "axios";
import { getWatchProviders } from "../utils/watchProviders";

interface Episode {
  id: number;
  episode_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string;
  isWatched?: boolean;
}

interface SeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
}

interface TvDetailPageProps {
  tmdbId: number;
  userId?: string;
  onBack: () => void;
}

const TvDetailPage = ({
  tmdbId,
  userId = "usuario_local_1",
  onBack,
}: TvDetailPageProps) => {
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonData, setSeasonData] = useState<{
    episodes: Episode[];
    videos?: { results: Array<{ site: string; type: string; key: string }> };
  } | null>(null);
  const [seasonLoading, setSeasonLoading] = useState<boolean>(false);

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  useEffect(() => {
    const loadTvDetails = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${apiUrl}/watched-tv/details/${tmdbId}`);
        const data = res.data;
        setDetail(data);

        if (data.seasons && data.seasons.length > 0) {
          const regularSeason = data.seasons.find(
            (s: SeasonSummary) => s.season_number > 0,
          );
          const initialSeason = regularSeason
            ? regularSeason.season_number
            : data.seasons.season_number;
          setSelectedSeason(initialSeason);
        }
      } catch (error) {
        console.error("Error cargando serie:", error);
      } finally {
        setLoading(false);
      }
    };
    loadTvDetails();
  }, [tmdbId, apiUrl]);

  useEffect(() => {
    if (!detail) return;
    const loadSeason = async () => {
      setSeasonLoading(true);
      try {
        const res = await axios.get(
          `${apiUrl}/watched-tv/details/${tmdbId}/season/${selectedSeason}`,
          { params: { userId } },
        );
        setSeasonData(res.data);
      } catch (error) {
        console.error("Error cargando temporada:", error);
      } finally {
        setSeasonLoading(false);
      }
    };
    loadSeason();
  }, [tmdbId, selectedSeason, detail, userId, apiUrl]);

  const handleToggleEpisode = async (episodeNumber: number) => {
    try {
      const res = await axios.post(`${apiUrl}/watched-tv/episodes/toggle`, {
        userId,
        tvShowTmdbId: tmdbId,
        seasonNumber: selectedSeason,
        episodeNumber,
      });

      setSeasonData((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          episodes: prev.episodes.map((ep) =>
            ep.episode_number === episodeNumber
              ? { ...ep, isWatched: res.data.watched }
              : ep,
          ),
        };
      });
    } catch (error) {
      console.error("Error marcando capítulo:", error);
    }
  };
  if (loading) {
    return (
      <div className="py-20 text-center">
        <p className="text-purple-400 animate-pulse font-semibold">
          Cargando ficha completa de la serie...
        </p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-slate-400">No se pudo cargar la serie.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-lg cursor-pointer"
        >
          ← Volver atrás
        </button>
      </div>
    );
  }

  const title = detail.name || detail.title || "Serie sin título";
  const originalTitle = detail.original_name || detail.original_title;
  const releaseDateFormatted = detail.first_air_date
    ? new Date(`${detail.first_air_date}T00:00:00`).toLocaleDateString()
    : "N/A";
  const genres: Array<{ id: number; name: string }> = detail.genres || [];
  const watchProviders = getWatchProviders(detail["watch/providers"]?.results);
  const providers = watchProviders?.providers || [];

  const seasonTrailer = seasonData?.videos?.results?.find(
    (v) => v.type === "Trailer" && v.site === "YouTube",
  );
  const generalTrailer = detail.videos?.results?.find(
    (v: any) => v.type === "Trailer" && v.site === "YouTube",
  );
  const activeTrailer = seasonTrailer || generalTrailer;

  let videoKey = "";
  if (activeTrailer?.key) {
    const rawKey = activeTrailer.key;
    videoKey = rawKey.includes("/")
      ? rawKey.substring(rawKey.lastIndexOf("/") + 1)
      : rawKey;
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <button
        type="button"
        onClick={onBack}
        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
      >
        ← Volver al listado
      </button>

      {/* Cabecera Panorámica */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">
        <div className="relative h-64 sm:h-80 w-full bg-slate-950">
          {detail.backdrop_path && (
            <img
              src={`https://image.tmdb.org/t/p/original${detail.backdrop_path}`}
              alt={title}
              className="w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
        </div>

        <div className="relative p-6 sm:p-8 -mt-32 flex flex-col sm:flex-row gap-6 items-start sm:items-end">
          {detail.poster_path && (
            <img
              src={`https://image.tmdb.org/t/p/w500${detail.poster_path}`}
              alt={title}
              className="w-32 sm:w-44 aspect-[2/3] object-cover rounded-2xl border-2 border-slate-800 shadow-2xl shrink-0"
            />
          )}

          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {detail.certification && detail.certification !== "N/A" && (
                <span className="px-2.5 py-0.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black rounded">
                  {detail.certification}
                </span>
              )}
              {genres.map((g) => (
                <span
                  key={g.id}
                  className="px-2.5 py-0.5 bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold rounded-full"
                >
                  {g.name}
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white">
              {title}
            </h1>
            <p className="text-xs text-slate-400 italic">
              Original: {originalTitle} • 📅 Estreno: {releaseDateFormatted} •
              ⭐ {Number(detail.vote_average || 0).toFixed(1)}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              {detail.overview || "Sin descripción disponible."}
            </p>
          </div>
        </div>
      </div>
      {/* Sección Principal: Temporadas + Tráiler y Reparto */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Columna Izquierda (2/3): Temporadas y Capítulos */}
        <div className="lg:col-span-2 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <h2 className="text-lg font-black text-purple-400">
              📺 Temporadas y Episodios
            </h2>
            {detail.seasons?.length > 0 && (
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(Number(e.target.value))}
                className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                {detail.seasons.map((s: SeasonSummary) => (
                  <option key={s.id} value={s.season_number}>
                    {s.name} ({s.episode_count} capítulos)
                  </option>
                ))}
              </select>
            )}
          </div>

          {seasonLoading ? (
            <p className="text-center text-sm text-slate-400 animate-pulse py-12">
              Cargando capítulos...
            </p>
          ) : (
            <div className="space-y-3">
              {seasonData?.episodes?.map((ep) => (
                <div
                  key={ep.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between ${
                    ep.isWatched
                      ? "bg-emerald-950/20 border-emerald-500/30"
                      : "bg-slate-950/60 border-slate-800/80"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start gap-4 flex-1 min-w-0">
                    {ep.still_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w500${ep.still_path}`}
                        alt={ep.name}
                        className="w-full sm:w-36 aspect-video object-cover rounded-lg shrink-0 bg-slate-800"
                      />
                    ) : (
                      <div className="w-full sm:w-36 aspect-video rounded-lg bg-slate-800 flex items-center justify-center text-xs text-slate-500 shrink-0">
                        <span>Capítulo {ep.episode_number}</span>
                      </div>
                    )}

                    <div className="space-y-1 min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-white">
                        {ep.episode_number}. {ep.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {ep.overview || "Sin descripción para este episodio."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleEpisode(ep.episode_number)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                      ep.isWatched
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
                    }`}
                  >
                    {ep.isWatched ? "✅ Visto" : "Marcar visto"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Columna Derecha (1/3): Tráiler y Reparto */}
        <div className="space-y-6">
          {/* Plataformas de Streaming */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                📺 Disponible En
              </h3>
              {watchProviders && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                    watchProviders.isPreferred
                      ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-300"
                      : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                  }`}
                >
                  {watchProviders.isPreferred
                    ? watchProviders.countryName
                    : `${watchProviders.countryName} (${watchProviders.countryCode})`}
                </span>
              )}
            </div>
            {providers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {providers.map((p: any, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg"
                  >
                    {p.provider_name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No reportado para streaming por suscripción.
              </p>
            )}
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold text-red-400 uppercase tracking-wider">
              {seasonTrailer
                ? `🎬 Tráiler - Temporada ${selectedSeason}`
                : "🎬 Tráiler Oficial"}
            </h3>
            {activeTrailer && videoKey ? (
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 bg-black">
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src={`https://youtube.com/embed/${videoKey}`}
                  title="YouTube Video Player"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-950/60 p-4 rounded-xl text-center">
                Tráiler no disponible para esta temporada.
              </p>
            )}
          </div>

          {detail.credits?.cast?.length > 0 && (
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-violet-400 uppercase tracking-wider">
                  Reparto
                </h3>
                <span className="text-[10px] text-slate-500">
                  Top {Math.min(detail.credits.cast.length, 20)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                {detail.credits.cast.slice(0, 20).map((actor: any) => (
                  <div
                    key={actor.id}
                    className="flex items-center gap-2.5 p-2 bg-slate-950/50 rounded-xl border border-slate-800/60 hover:border-violet-500/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-800 overflow-hidden shrink-0 border border-slate-700">
                      {actor.profile_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w200${actor.profile_path}`}
                          alt={actor.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">
                          {actor.name?.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-200 truncate">
                        {actor.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {actor.character}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TvDetailPage;
