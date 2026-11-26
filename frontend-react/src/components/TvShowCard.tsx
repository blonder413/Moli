import { useState, useEffect } from "react";
import axios from "axios";

export interface WatchedTvRecord {
  id: string;
  userId: string;
  tmdbId: number;
  showTitle: string;
  originalTitle?: string;
  firstAirYear?: string;
  voteAverage?: number;
  certification?: string;
  genres?: string;
  isWatched: boolean;
  createdAt: string;
}

interface TvShowCardProps {
  record: WatchedTvRecord;
  onViewDetails: (tmdbId: number) => void;
  onMarkAsWatched?: (id: string, title: string) => void;
}

const TvShowCard = ({
  record,
  onViewDetails,
  onMarkAsWatched,
}: TvShowCardProps) => {
  const [posterPath, setPosterPath] = useState<string | null>(null);

  useEffect(() => {
    const loadPoster = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
        const response = await axios.get(
          `${apiUrl}/watched-tv/details/${record.tmdbId}`,
        );
        setPosterPath(response.data?.poster_path || null);
      } catch (error) {
        console.error(
          `Error cargando carátula de serie ${record.tmdbId}:`,
          error,
        );
      }
    };
    loadPoster();
  }, [record.tmdbId]);

  const title = record.showTitle || `Serie ID: ${record.tmdbId}`;
  const posterUrl = posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : null;
  const hasDifferentOriginalTitle =
    Boolean(record.originalTitle) && record.originalTitle !== title;

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl overflow-hidden flex flex-col justify-between relative shadow-md group animate-fade-in">
      {/* Etiqueta de Estado */}
      <div className="absolute top-2 right-2 z-10">
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
            record.isWatched
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
              : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
          }`}
        >
          {record.isWatched ? "VISTA" : "PENDIENTE"}
        </span>
      </div>

      {/* Carátula */}
      <div className="relative aspect-[2/3] bg-slate-800 w-full overflow-hidden">
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-[10px] p-2 text-center">
            Cargando carátula...
          </div>
        )}

        {Number(record.voteAverage) > 0 && (
          <div className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-md border border-amber-500/30 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md z-10">
            <span className="text-[10px]">⭐</span>
            <span className="text-[11px] font-black text-amber-400">
              {Number(record.voteAverage).toFixed(1)}
            </span>
          </div>
        )}
      </div>

      {/* Información */}
      <div className="p-3 flex flex-col gap-2 flex-1 justify-between">
        <div className="space-y-2">
          <div className="relative h-[40px] flex flex-col justify-center overflow-hidden">
            <h3
              className={`font-bold text-xs text-white transition-all duration-300 leading-tight ${
                hasDifferentOriginalTitle
                  ? "group-hover:opacity-0 group-hover:-translate-y-3"
                  : ""
              }`}
            >
              {title}
            </h3>
            {hasDifferentOriginalTitle && (
              <h3 className="font-bold text-xs text-purple-400 absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-[-50%] transition-all duration-300 pointer-events-none leading-tight line-clamp-2">
                📺 {record.originalTitle}
              </h3>
            )}
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/60 pt-2">
            <span>📅 {record.firstAirYear || "N/A"}</span>
            {record.certification && record.certification !== "N/A" && (
              <span className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-400 font-bold">
                {record.certification}
              </span>
            )}
          </div>

          {record.genres && (
            <p className="text-[10px] text-slate-400 truncate">
              🏷️ {record.genres}
            </p>
          )}
        </div>

        {/* Botones */}
        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={() => onViewDetails(record.tmdbId)}
            className="w-full py-1.5 px-3 bg-gradient-to-r from-slate-800 to-slate-900/80 hover:from-purple-950/40 hover:to-slate-900 border border-slate-800 hover:border-purple-500/40 text-[11px] font-medium text-slate-300 hover:text-purple-400 rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Temporadas & Capítulos
          </button>

          {!record.isWatched && onMarkAsWatched && (
            <button
              type="button"
              onClick={() => onMarkAsWatched(record.id, title)}
              className="w-full py-1.5 px-3 bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400 rounded-lg transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              ✅ Marcar serie vista
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TvShowCard;
