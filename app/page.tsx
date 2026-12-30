// page.tsx
// Fetch the image objects from the database and
// pass them to the DataExplorerClient.
//
// Flow for fetching data.
// page.tsx
//    crystalDataSource.getImageObjects
//       weaviateQueries.getImageObjectsFromWeaviate
//          api/weaviate/nearest/route.ts
//                - or -
//       jsonQueries.getImageObjectsFromJson
//          (gets data from disk directly)
//
// Notes on context providers.
// This component sets up context providers.
// The SelectionContext.SelectionProvider provides the name of the
// currently selected image.  The LogPanel.LogProvider allows
// components to log messages for display on the screen.

import { getImageObjects } from "@/lib/data/crystalDataSource";
import type { ImageDatabaseObject } from "@/types/ImageDatabaseObject";
import DataExplorerClient from "@/components/DataExplorerClient";

// context providers
import { LogProvider } from "@/components/LogPanel";
import { SelectionProvider } from "@/components/SelectionContext";

// ************************************************
export default async function Page() {

  let image_objects: ImageDatabaseObject[] = [];
  let error: string | null = null;
  let dbStatus: string;

  try {
    const { items, dbStatus } = await getImageObjects(100);
    console.log("Inside page.tsx, data objects returned ", items.length, "objects ", dbStatus);
    image_objects = items as ImageDatabaseObject[];

  } catch (err: any) {
    error = err?.message ?? "Unknown error querying image database objects.";
  }

  return (
      <LogProvider>
          <SelectionProvider>
              <DataExplorerClient crystals={image_objects} error={error}/>;
          </SelectionProvider>
      </LogProvider>
  );
}
