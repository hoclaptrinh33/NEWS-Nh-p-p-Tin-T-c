"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CmsTagItem } from "@/lib/cms-api-client";

type TagComposerProps = {
  availableTags: CmsTagItem[];
  selectedTagIds: number[];
  onSelectedTagIdsChange: (nextTagIds: number[]) => void;
  onAvailableTagsChange: (updater: (current: CmsTagItem[]) => CmsTagItem[]) => void;
  onCreateTag: (name: string) => Promise<CmsTagItem>;
  disabled?: boolean;
  maxTags?: number;
  onError?: (message: string | null) => void;
};

type SuggestionItem = {
  id: number;
  name: string;
  slug: string;
};

const DEFAULT_MAX_TAGS = 15;

function parsePositiveInteger(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function foldVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function normalizeQuery(rawValue: string): string {
  return rawValue.replace(/^#+/, "").trim();
}

function sanitizeTagName(rawValue: string): string {
  return normalizeQuery(rawValue)
    .replace(/\s+/g, "")
    .replace(/[^\p{L}\p{N}_]/gu, "");
}

function validateTagName(rawValue: string): string | null {
  if (!rawValue) {
    return "Tên hashtag không được để trống.";
  }
  if (rawValue.length < 2) {
    return "Hashtag cần ít nhất 2 ký tự.";
  }
  if (rawValue.length > 32) {
    return "Hashtag tối đa 32 ký tự.";
  }
  if (/^\d+$/.test(rawValue)) {
    return "Hashtag không được chỉ chứa số.";
  }
  return null;
}

function toggleNumberInList(currentList: number[], nextValue: number): number[] {
  if (currentList.includes(nextValue)) {
    return currentList.filter((item) => item !== nextValue);
  }
  return [...currentList, nextValue];
}

export function TagComposer({
  availableTags,
  selectedTagIds,
  onSelectedTagIdsChange,
  onAvailableTagsChange,
  onCreateTag,
  disabled = false,
  maxTags = DEFAULT_MAX_TAGS,
  onError,
}: TagComposerProps) {
  const [inputValue, setInputValue] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCreatingTag, setIsCreatingTag] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const selectedTagSet = useMemo(() => new Set(selectedTagIds), [selectedTagIds]);

  const selectedTags = useMemo(() => {
    const byId = new Map<number, CmsTagItem>();
    availableTags.forEach((tag) => {
      const tagId = parsePositiveInteger(tag.id);
      if (tagId) {
        byId.set(tagId, tag);
      }
    });

    return selectedTagIds
      .map((tagId) => {
        const tag = byId.get(tagId);
        if (!tag) return null;
        return {
          id: tagId,
          name: tag.name,
        };
      })
      .filter((tag): tag is { id: number; name: string } => tag !== null);
  }, [availableTags, selectedTagIds]);

  const queryText = useMemo(() => normalizeQuery(inputValue), [inputValue]);
  const foldedQuery = useMemo(() => foldVietnamese(queryText), [queryText]);

  const filteredSuggestions = useMemo(() => {
    const suggestions: SuggestionItem[] = [];

    availableTags.forEach((tag) => {
      const tagId = parsePositiveInteger(tag.id);
      if (!tagId || selectedTagSet.has(tagId)) {
        return;
      }

      const foldedName = foldVietnamese(tag.name);
      if (!foldedQuery) {
        suggestions.push({ id: tagId, name: tag.name, slug: tag.slug });
        return;
      }

      if (foldedName.includes(foldedQuery)) {
        suggestions.push({ id: tagId, name: tag.name, slug: tag.slug });
      }
    });

    suggestions.sort((left, right) => {
      const leftFolded = foldVietnamese(left.name);
      const rightFolded = foldVietnamese(right.name);
      const leftStartsWith = foldedQuery ? leftFolded.startsWith(foldedQuery) : false;
      const rightStartsWith = foldedQuery ? rightFolded.startsWith(foldedQuery) : false;

      if (leftStartsWith !== rightStartsWith) {
        return leftStartsWith ? -1 : 1;
      }
      return leftFolded.localeCompare(rightFolded, "vi");
    });

    return suggestions.slice(0, 8);
  }, [availableTags, foldedQuery, selectedTagSet]);

  const canCreateNewTag = useMemo(() => {
    if (!queryText) {
      return false;
    }

    const sanitizedName = sanitizeTagName(queryText);
    const validationError = validateTagName(sanitizedName);
    if (validationError) {
      return false;
    }

    const existed = availableTags.some((tag) => foldVietnamese(tag.name) === foldVietnamese(sanitizedName));
    return !existed;
  }, [availableTags, queryText]);

  useEffect(() => {
    if (!isDropdownOpen) {
      return;
    }

    const handleDocumentClick = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, [isDropdownOpen]);

  useEffect(() => {
    const suggestionSize = filteredSuggestions.length + (canCreateNewTag ? 1 : 0);
    if (!suggestionSize) {
      setActiveIndex(0);
      return;
    }

    if (activeIndex >= suggestionSize) {
      setActiveIndex(0);
    }
  }, [activeIndex, canCreateNewTag, filteredSuggestions.length]);

  async function createTagFromQuery() {
    const sanitizedName = sanitizeTagName(queryText);
    const validationError = validateTagName(sanitizedName);

    if (validationError) {
      onError?.(validationError);
      return;
    }

    if (selectedTagIds.length >= maxTags) {
      onError?.(`Bạn chỉ có thể chọn tối đa ${maxTags} hashtag.`);
      return;
    }

    setIsCreatingTag(true);
    onError?.(null);

    try {
      const createdTag = await onCreateTag(sanitizedName);
      const createdTagId = parsePositiveInteger(createdTag.id);
      if (!createdTagId) {
        onError?.("Không thể xử lý hashtag mới vừa tạo. Vui lòng thử lại.");
        return;
      }

      onAvailableTagsChange((currentTags) => {
        const existed = currentTags.some((tag) => tag.id === createdTag.id);
        if (existed) {
          return currentTags;
        }
        return [...currentTags, createdTag];
      });

      onSelectedTagIdsChange(toggleNumberInList(selectedTagIds, createdTagId));
      setInputValue("");
      setIsDropdownOpen(false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Tạo hashtag mới thất bại.";
      onError?.(errorMessage);
    } finally {
      setIsCreatingTag(false);
    }
  }

  function selectSuggestion(suggestion: SuggestionItem) {
    if (selectedTagIds.length >= maxTags) {
      onError?.(`Bạn chỉ có thể chọn tối đa ${maxTags} hashtag.`);
      return;
    }

    onError?.(null);
    onSelectedTagIdsChange(toggleNumberInList(selectedTagIds, suggestion.id));
    setInputValue("");
    setIsDropdownOpen(false);
  }

  function removeTag(tagId: number) {
    onError?.(null);
    onSelectedTagIdsChange(selectedTagIds.filter((item) => item !== tagId));
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const suggestionSize = filteredSuggestions.length + (canCreateNewTag ? 1 : 0);

    if (event.key === "Backspace" && !queryText && selectedTagIds.length > 0) {
      event.preventDefault();
      removeTag(selectedTagIds[selectedTagIds.length - 1]);
      return;
    }

    if (event.key === "ArrowDown" && suggestionSize > 0) {
      event.preventDefault();
      setIsDropdownOpen(true);
      setActiveIndex((prev) => (prev + 1) % suggestionSize);
      return;
    }

    if (event.key === "ArrowUp" && suggestionSize > 0) {
      event.preventDefault();
      setIsDropdownOpen(true);
      setActiveIndex((prev) => (prev - 1 + suggestionSize) % suggestionSize);
      return;
    }

    if (event.key === "Escape") {
      setIsDropdownOpen(false);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      if (isDropdownOpen && filteredSuggestions[activeIndex]) {
        selectSuggestion(filteredSuggestions[activeIndex]);
        return;
      }

      if (isDropdownOpen && canCreateNewTag && activeIndex === filteredSuggestions.length) {
        void createTagFromQuery();
        return;
      }

      if (filteredSuggestions.length > 0) {
        selectSuggestion(filteredSuggestions[0]);
        return;
      }

      if (canCreateNewTag) {
        void createTagFromQuery();
      }
    }
  }

  const badgeStyle = (isActive: boolean) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    padding: "0.35rem 0.75rem",
    borderRadius: "999px",
    border: isActive ? "1px solid var(--color-primary)" : "1px solid var(--border-soft)",
    color: isActive ? "var(--color-primary)" : "var(--color-text-primary)",
    background: isActive ? "color-mix(in srgb, var(--color-primary), transparent 92%)" : "transparent",
    fontSize: "0.88rem",
    fontWeight: 600,
  });

  return (
    <div ref={wrapperRef}>
      <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.8rem" }}>Thẻ nội dung (Tags)</h3>

      <div
        style={{
          border: "1px solid var(--border-soft)",
          borderRadius: "12px",
          padding: "0.5rem 0.6rem",
          background: "var(--color-surface)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.45rem" }}>
          {selectedTags.map((tag) => (
            <span key={tag.id} style={badgeStyle(true)}>
              #{tag.name}
              <button
                type="button"
                onClick={() => removeTag(tag.id)}
                disabled={disabled || isCreatingTag}
                aria-label={`Xóa hashtag ${tag.name}`}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "inherit",
                  cursor: disabled || isCreatingTag ? "not-allowed" : "pointer",
                  fontSize: "0.95rem",
                  lineHeight: 1,
                  padding: 0,
                }}
              >
                ×
              </button>
            </span>
          ))}

          <input
            type="text"
            value={inputValue}
            disabled={disabled || isCreatingTag || selectedTagIds.length >= maxTags}
            onChange={(event) => {
              const nextValue = event.target.value;
              if (nextValue.startsWith("#") || nextValue === "") {
                setInputValue(nextValue);
              } else {
                setInputValue(`#${nextValue}`);
              }
              setIsDropdownOpen(true);
              setActiveIndex(0);
              onError?.(null);
            }}
            onFocus={() => setIsDropdownOpen(true)}
            onKeyDown={handleInputKeyDown}
            placeholder={selectedTagIds.length >= maxTags ? `Đã đạt tối đa ${maxTags} hashtag` : "#nhaphtag"}
            style={{
              flex: 1,
              minWidth: "120px",
              border: "none",
              background: "transparent",
              color: "var(--color-text-primary)",
              outline: "none",
              fontSize: "0.95rem",
            }}
          />
        </div>
      </div>

      <p className="meta-text" style={{ marginTop: "0.45rem" }}>
        Mẹo: gõ # rồi Enter để chọn nhanh. Hỗ trợ tối đa {maxTags} hashtag mỗi bài viết.
      </p>

      {isDropdownOpen && (filteredSuggestions.length > 0 || canCreateNewTag) && (
        <div
          style={{
            marginTop: "0.55rem",
            border: "1px solid var(--border-soft)",
            borderRadius: "12px",
            background: "var(--color-surface)",
            boxShadow: "0 10px 28px -20px rgba(0,0,0,0.45)",
            overflow: "hidden",
          }}
        >
          {filteredSuggestions.map((suggestion, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => selectSuggestion(suggestion)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: "none",
                  borderBottom: "1px solid var(--border-soft)",
                  padding: "0.7rem 0.8rem",
                  background: isActive
                    ? "color-mix(in srgb, var(--color-primary), transparent 90%)"
                    : "transparent",
                  color: "var(--color-text-primary)",
                  cursor: "pointer",
                  fontSize: "0.92rem",
                }}
              >
                <span style={badgeStyle(false)}>#{suggestion.name}</span>
              </button>
            );
          })}

          {canCreateNewTag && (
            <button
              type="button"
              onClick={() => void createTagFromQuery()}
              disabled={isCreatingTag}
              style={{
                width: "100%",
                textAlign: "left",
                border: "none",
                padding: "0.7rem 0.8rem",
                background:
                  activeIndex === filteredSuggestions.length
                    ? "color-mix(in srgb, var(--color-primary), transparent 90%)"
                    : "transparent",
                color: "var(--color-primary)",
                cursor: isCreatingTag ? "not-allowed" : "pointer",
                fontSize: "0.92rem",
                fontWeight: 600,
              }}
            >
              {isCreatingTag ? "Đang tạo hashtag mới..." : `Tạo hashtag mới #${sanitizeTagName(queryText)}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
