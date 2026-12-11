"use client";
import type { ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import { LinkButton } from "../../components/button/LinkButton.js";
import { Container } from "../../components/container/Container.js";
import { ErrorState } from "../../components/error-state/ErrorState.js";
import { Link } from "../../components/link/Link.js";
import { SearchField } from "../../components/search-field/SearchField.js";
import { HomeIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { notFoundAttributes, notFoundCopy, notFoundSlots } from "./variants.js";

export interface NotFoundTemplateSearch {
  /** The field's visible label, e.g. "Search courses". */
  label: string;
  placeholder?: string;
  onSubmit: (query: string) => void;
}

export interface NotFoundTemplateProps {
  /** Defaults to the error state's "Page not found". */
  title?: ReactNode;
  /** Defaults to the error state's not-found body. */
  body?: ReactNode;
  illustration?: ReactNode;
  /** When set, search is the main recovery and the home action becomes a link. */
  search?: NotFoundTemplateSearch;
  /** The home page's URL (the link under search). */
  homeHref: string;
  /** Goes home when there is no search (a button, so apps route without a reload). */
  onHome?: () => void;
  /** One optional extra way out, such as "Browse the catalogue". */
  secondaryLink?: { label: string; href: string };
  labels?: Partial<Record<keyof typeof notFoundCopy, string>>;
  className?: string;
}

/** A full 404 page body: what happened, then search or a way home. */
export function NotFoundTemplate({ title, body, illustration, search, homeHref, onHome, secondaryLink, labels, className }: NotFoundTemplateProps) {
  const copy = { ...notFoundCopy, ...labels };
  const { className: root, ...data } = notFoundAttributes({});
  const actions = search ? (
    <>
      <div role="search" className={notFoundSlots.search}>
        <SearchField label={search.label} placeholder={search.placeholder} onSubmit={search.onSubmit} />
      </div>
      <div className={notFoundSlots.links}>
        <Link href={homeHref}>{copy.home}</Link>
        {secondaryLink && <Link href={secondaryLink.href}>{secondaryLink.label}</Link>}
      </div>
    </>
  ) : (
    <>
      {onHome ? (
        <Button leadingIcon={<HomeIcon />} onPress={onHome}>
          {copy.home}
        </Button>
      ) : (
        <LinkButton leadingIcon={<HomeIcon />} href={homeHref}>
          {copy.home}
        </LinkButton>
      )}
      {secondaryLink && <Link href={secondaryLink.href}>{secondaryLink.label}</Link>}
    </>
  );
  return (
    <Container width="content" {...data} className={cx(root, className)}>
      <ErrorState kind="notFound" size="page" headingLevel={1} title={title} illustration={illustration} actions={actions}>
        {body}
      </ErrorState>
    </Container>
  );
}
