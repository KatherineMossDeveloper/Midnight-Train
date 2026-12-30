// lib/data/types.ts
// types used for fetching data
//
// export type DataSourceKind             data came from weaviate or json.
// export type NeighborCenter             the centroid image for a kmeans group.
// export type NeighborRecord             the data for one nearest neighbor image.
// export type GetNeighborsResult         NeighborCenter + NeighborRecord + source
// export interface ImageDatabaseObject   all data for one record in the db (see Page.tsx)
// export interface DbStatus              status of Weaviate (see WeaviateStatus).
// export interface ImageObjectsResult    ImageDatabaseObject + DbStatus (crystalDataSource)
//

export type DataSourceKind = "weaviate" | "json";

export type NeighborCenter = {
  id: string;
  image_id: string;
  kmeans_group?: number;
};

export type NeighborRecord = {
  id: string;            // Weaviate UUID
  image_id: string;      // the file name; e.g., CEX (1).png.
  kmeans_group?: number; // K-means cluster (group) number
  distance?: number;     // distance from the image in question.
};

export type GetNeighborsResult =
{
    center: NeighborCenter;       // The image whose neighbors we found.
    neighbors: NeighborRecord[];  // The nearest neighbors.
    source: string;               // The data source.
};

export interface ImageDatabaseObject {
  id: string;             // Weaviate UUID
  image_id: string;       // the file name; e.g., CEX (1).png.
  class_label: string;    // the model's image classification; e.g., CEX or PG
  confidence: number;     // percent of the model's confidence in the classification.
  image_entropy: number;  // image entropy number.
  png_timestamp: string;  // timestamp int the image file's header.
  pca_x: number | null;   //  PCA 2D x position in the K-means PCA graph
  pca_y: number | null;   //  PCA 2D y position in the K-means PCA graph
  kmeans_group: number;   //  K-means group number.
}

export interface DbStatus {
  ok: boolean;
  source: "weaviate" | "json";
  message: string;
  weaviateVersion?: string;
}

export interface ImageObjectsResult {
  items: ImageDatabaseObject[];
  dbStatus: DbStatus;
}
