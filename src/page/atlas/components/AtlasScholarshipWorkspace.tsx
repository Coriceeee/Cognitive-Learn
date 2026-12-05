import HavenScholarshipExplorer from "../../haven/HavenScholarshipExplorer";

/** Canonical ATLAS workspace for sourced scholarship opportunities.
 * The legacy Haven route is redirected to this view; the underlying catalogue
 * and its evidence limitations remain unchanged.
 */
export default function AtlasScholarshipWorkspace() {
  return <HavenScholarshipExplorer moduleLabel="ATLAS" />;
}
