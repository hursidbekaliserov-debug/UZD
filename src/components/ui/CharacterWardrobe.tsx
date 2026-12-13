import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export const CharacterWardrobe: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const character = useGameStore((s) => s.character);
  const updateCharacter = useGameStore((s) => s.updateCharacter);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Header */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <button
          onClick={() => setScreen('menu')}
          className="bg-[#0d0e12]/90 hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-red-500" /> BACK
        </button>
        <div className="bg-[#0d0e12]/90 border border-white/10 border-l-4 border-l-red-600 px-5 py-2.5 rounded-lg">
          <h1 className="font-display text-lg font-bold tracking-wider">CHARACTER WARDROBE</h1>
        </div>
      </div>

      {/* Wardrobe Panel */}
      <div className="flex justify-end pointer-events-auto">
        <div className="bg-[#0d0e12]/92 backdrop-blur-md border border-white/10 rounded-xl p-5 w-full max-w-sm max-h-[75vh] overflow-y-auto space-y-4 text-xs">
          <div>
            <div className="text-zinc-400 font-semibold mb-2">HAIRSTYLE</div>
            <div className="grid grid-cols-3 gap-2">
              {(['short_fade', 'buzz', 'slick_back', 'curly', 'long'] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => updateCharacter({ hairStyle: h })}
                  className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${
                    character.hairStyle === h ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {h.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">HAIR & BEARD COLOR</div>
            <div className="grid grid-cols-5 gap-2">
              {['#1c1917', '#451a03', '#78350f', '#a1a1aa', '#eab308'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateCharacter({ hairColor: c })}
                  className={`h-8 rounded-md border-2 cursor-pointer ${
                    character.hairColor === c ? 'border-red-500' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">BEARD STYLE</div>
            <div className="grid grid-cols-4 gap-2">
              {(['none', 'stubble', 'short_boxed', 'full'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => updateCharacter({ beardStyle: b })}
                  className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${
                    character.beardStyle === b ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {b.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">TOP CLOTHING</div>
            <div className="grid grid-cols-4 gap-2">
              {(['tshirt', 'hoodie', 'jacket', 'polo'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => updateCharacter({ topType: t })}
                  className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${
                    character.topType === t ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">TOP COLOR</div>
            <div className="grid grid-cols-5 gap-2">
              {['#18181b', '#dc2626', '#f8fafc', '#1d4ed8', '#15803d'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateCharacter({ topColor: c })}
                  className={`h-8 rounded-md border-2 cursor-pointer ${
                    character.topColor === c ? 'border-red-500' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">TROUSERS</div>
            <div className="grid grid-cols-3 gap-2">
              {(['jeans', 'joggers', 'chinos'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => updateCharacter({ pantsType: p })}
                  className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${
                    character.pantsType === p ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">SHOES</div>
            <div className="grid grid-cols-4 gap-2">
              {['#f4f4f5', '#18181b', '#dc2626', '#ca8a04'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateCharacter({ shoeColor: c })}
                  className={`h-8 rounded-md border-2 cursor-pointer ${
                    character.shoeColor === c ? 'border-red-500' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">ACCESSORIES</div>
            <div className="grid grid-cols-4 gap-2">
              {(['none', 'sunglasses', 'cap', 'watch'] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => updateCharacter({ accessory: a })}
                  className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${
                    character.accessory === a ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

