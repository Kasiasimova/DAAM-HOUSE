import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { DishItem, FormatOption, formatSom } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';

interface DishDetailModalProps {
  dish: DishItem | null;
  lang: Language;
  onClose: () => void;
  onAdd: (dish: DishItem, format: FormatOption, quantity: number) => void;
}

export function DishDetailModal({ dish, lang, onClose, onAdd }: DishDetailModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const t = TRANSLATIONS[lang].modal;

  useEffect(() => {
    setSelectedIndex(0);
    setQuantity(1);
  }, [dish?.id]);

  useEffect(() => {
    if (!dish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dish, onClose]);

  if (!dish) return null;

  const selectedFormat = dish.formats[selectedIndex] ?? dish.formats[0];

  const handleConfirm = () => {
    onAdd(dish, selectedFormat, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#123C2D]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#123C2D]/15 bg-[#FAF7F2] text-[#1F2421] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#123C2D]/15 bg-[#FAF7F2]/95 text-[#123C2D] transition-colors hover:bg-[#123C2D] hover:text-[#FAF7F2]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="overflow-y-auto">
          {dish.image && (
            <div className="aspect-[16/10] w-full bg-[#EDE5D8]">
              <ResilientImage
                src={dish.image}
                alt={dish.name[lang]}
                cropMode={dish.cropMode ?? 'full'}
                loading="eager"
              />
            </div>
          )}

          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#56615B] uppercase">
                {dish.category[lang]} · DAAM HOUSE
              </p>
              <h3
                id="dish-modal-title"
                className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-4xl"
              >
                {dish.name[lang]}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[#56615B]">
                {dish.shortDescription[lang]}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-[#123C2D] uppercase">
                {t.chooseFormat}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {dish.formats.map((fmt, index) => {
                  const active = index === selectedIndex;
                  const fmtLabel = lang === 'ky' && fmt.labelKy ? fmt.labelKy : fmt.label;
                  return (
                    <button
                      key={fmt.label}
                      type="button"
                      onClick={() => setSelectedIndex(index)}
                      className={`min-h-[44px] rounded-lg border px-4 py-2 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#123C2D] bg-[#123C2D] text-[#FAF7F2]'
                          : 'border-[#123C2D]/20 bg-white text-[#1F2421] hover:border-[#123C2D]'
                      }`}
                    >
                      <span className="tabular-nums">{fmtLabel}</span>
                      {fmt.price !== null && (
                        <span
                          className={`ml-2 tabular-nums ${
                            active ? 'text-[#FAF7F2]/85' : 'text-[#56615B]'
                          }`}
                        >
                          · {formatSom(fmt.price)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedFormat.price === null && (
                <p className="mt-2.5 text-sm text-[#56615B]">
                  {selectedFormat.priceNote?.[lang] ?? t.priceConfirmedOnOrder}
                </p>
              )}
            </div>

            {dish.ingredients[lang].length > 0 && (
              <div className="border-t border-[#123C2D]/10 pt-5">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#123C2D] uppercase">
                  {t.ingredientsTitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#1F2421]">
                  {dish.ingredients[lang].join(', ')}.
                </p>
                {dish.note && (
                  <p className="mt-3 text-sm text-[#56615B]">{dish.note[lang]}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#123C2D]/10 bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center justify-between gap-4 sm:justify-start">
            <div className="flex items-center rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={t.decreaseAria}
                className="flex h-11 w-11 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#123C2D]/10"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#1F2421]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label={t.increaseAria}
                className="flex h-11 w-11 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#123C2D]/10"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="text-right sm:text-left">
              <p className="text-xs text-[#56615B]">{t.costLabel}</p>
              <p className="text-base font-semibold tabular-nums text-[#123C2D]">
                {selectedFormat.price !== null
                  ? formatSom(selectedFormat.price * quantity)
                  : t.onRequestShort}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[48px] w-full rounded-lg bg-[#123C2D] px-6 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22] sm:w-auto"
          >
            {t.addBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
