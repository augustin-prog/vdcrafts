import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Ancienne page « guide ». Elle est remplacée par la page Aide (FAQ, guides par
 * type de support et tutoriels) : les liens existants continuent de fonctionner.
 */
export const Route = createFileRoute("/guide")({
  beforeLoad: () => {
    throw redirect({ to: "/aide" });
  },
  component: () => null,
});