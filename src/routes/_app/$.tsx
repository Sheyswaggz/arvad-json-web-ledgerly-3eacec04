import { createFileRoute } from "@tanstack/react-router";
import { NotFoundState } from "../../shell/client/RouteStates";

/** A path no route claims: a signed-in person sees it inside their frame; the layout hands a visitor to the root. */
export const Route = createFileRoute("/_app/$")({ component: NotFoundState });
