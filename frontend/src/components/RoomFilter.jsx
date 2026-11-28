import React from 'react';
import { ROOMS } from '../constants/options';

export default function RoomFilter({ selectedRoom, onSelectRoom, roomStats, totalItems }) {
  return (
    // Los chips se reparten en varias filas (flex-wrap) para que nunca haga falta scroll lateral
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {ROOMS.map((room) => {
        const isSelected = selectedRoom === room.id;
        const count = room.id === 'all'
          ? totalItems
          : (roomStats && roomStats[room.id] ? roomStats[room.id].count : 0);

        return (
          <button
            key={room.id}
            onClick={() => onSelectRoom(room.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-[13px] font-medium transition-all duration-200 ${
              isSelected
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <span className="text-sm leading-none">{room.emoji}</span>
            <span>{room.label}</span>
            <span
              className={`min-w-[1.25rem] text-center px-1.5 py-0.5 rounded-full text-[11px] leading-none font-semibold ${
                isSelected
                  ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900'
                  : count > 0
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
