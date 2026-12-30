// DataExplorerClient.tsx
// This component takes the data from page.tsx as a parameter and acts
// as the main driver for Midnight Train.
//
// function handleClearGraph
// function handleAddNeighbors(center, neighbors, k_limit)
// export default function DataExplorerClient
//
// Notes on forwardRef components.
// Some of the components are forwardRef because the parent needs to call
// functions in them.  For example, if the user clicks a 'copy to clipboard'
// button for the Entropy graph, then the parent will need to call functions
// in the GraphScatterEntropy component to fulfill the request.
//

"use client";

// react
import { useEffect, useState, useRef } from "react";

// data
import type { NeighborCenter, NeighborRecord } from "@/lib/data/types";
import type { ImageDatabaseObject } from "@/types/ImageDatabaseObject";
import type { GraphNode, GraphLink } from "@/types/FDGtypes";
import { getNeighborsClient } from "@/lib/api/crystalsClient";
import { toGalleryData, toKmeansData, toEntropyData, toParallelCoordinatesData } from  "@/lib/dataMapper";

// copy to clipboard buttons
import type { GraphForceDirectedFunctions } from "@/components/GraphForceDirected";
import type { GraphScatterPCAKmeansFunctions } from "@/components/GraphScatterPCAKmeans";
import type { GraphScatterEntropyFunctions } from "@/components/GraphScatterEntropy";
import type { GraphParallelCoordinatesFunctions } from  "@/components/GraphParallelCoordinates";

// UI components.
import LogPanel from "@/components/LogPanel";
import CamAccordion from "@/components/CamAccordion";
import GraphForceDirected from "@/components/GraphForceDirected";
import GraphHistogram from "@/components/GraphHistogram";
import ImageGallery, { ImageGalleryPoint } from "@/components/ImageGallery";
import GraphScatterEntropy, { EntropyPoint } from "@/components/GraphScatterEntropy";
import GraphScatterPCAKmeans, { PCAKmeansPoint } from "@/components/GraphScatterPCAKmeans";
import GraphParallelCoordinates, { ParallelCoordinatesPoint } from "@/components/GraphParallelCoordinates";
import ImageSlider from "@/components/ImageSlider";
import WeaviateStatus from "@/components/WeaviateStatus";

// extras.
import { TOOLTIP_TEXT } from "@/lib/toolTipsText";
import { mergeGraphData } from "@/lib/graphUtilities";
import Tooltip from "@/components/ui/Tooltip";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";

import { useSelection } from "@/components/SelectionContext";


// ************************************************
export default function DataExplorerClient({ crystals, error }: {
                                             crystals: ImageDatabaseObject[];
                                             error: string | null; }) {

  // Listen for changes to the currently selected filename.
  const { selectedFilename } = useSelection();

  // hooks for copy-to-clipboard buttons.
  const fdgRef = useRef<GraphForceDirectedFunctions | null>(null);
  const gskRef = useRef<GraphScatterPCAKmeansFunctions | null>(null);
  const entRef = useRef<GraphScatterEntropyFunctions | null>(null);
  const parRef = useRef<GraphParallelCoordinatesFunctions | null>(null);

  // hooks for hiding the log, maintaining FDG data, tracking parallel coordinates checkboxes.
  const [isVisible, setIsVisible] = useState(true);
  const [graphNodes, setGraphNodes] = useState<Map<string, GraphNode>>(new Map());
  const [graphEdges, setGraphEdges] = useState<GraphLink[]>([]);
  const [visibleClusters, setVisibleClusters] = useState<number[]>([0, 1, 2, 3]);

  const hasData = !error;
  const imageFiles: ImageGalleryPoint[] = hasData ? toGalleryData(crystals) : [];
  const PCAkmeansData: PCAKmeansPoint[] = hasData ? toKmeansData(crystals) : [];
  const entropyData: EntropyPoint[] = hasData ? toEntropyData(crystals) : [];
  const parallelcoordinatesData: ParallelCoordinatesPoint[] = hasData ? toParallelCoordinatesData(crystals) : [];
  const camImages: string[] = hasData ? crystals.map(c => c.image_id) : [];

  // Get the metadata for the selected image, if one has been selected.
  const selectedMeta = selectedFilename ?
                     imageFiles.find(image => image.image_id === selectedFilename) : null;

  useEffect(() =>
  {
    async function fetchNeighbors()
    {
       try {
         if (!selectedFilename || !selectedMeta) return;
         await handleAddNeighbors(selectedMeta.image_id, selectedFilename, k_limit);

    } catch (err) {
        console.error("Inside DataExplorerClient, failed to fetch neighbors:", err);
    }
  }
  fetchNeighbors();
  }, [selectedFilename]);

  // clear the FDG when the 'clear FDG' button is pressed.
  function handleClearGraph() {
    setGraphNodes(new Map());
    setGraphEdges([]);
  }
  const k_limit = 5;

  // add nodes and edges to the FDG by calling /lib/graphUtilities.mergeGraphData
  async function handleAddNeighbors(selectedId: string, selectedFile: string, k_limit: number ) {

    const result = await getNeighborsClient({ id: selectedId, imageId: selectedFile,
                                              k: k_limit});
    const { newNodes, newEdges } = mergeGraphData( graphNodes, graphEdges,
                                                   result.center, result.neighbors);
    setGraphNodes(newNodes);
    setGraphEdges(newEdges);
  }

  // State to track visibility of the log message component
  const toggleVisibility = () => { setIsVisible(prev => !prev); };

  // Parallel Coordinates component checkbox tracking.
  function toggleCluster(cluster: number) {
    setVisibleClusters(prev =>
      prev.includes(cluster)
        ? prev.filter(c => c !== cluster)
        : [...prev, cluster]
    );
  }


  return (
          // header section with title and database status.
          <main className="min-h-screen p-6 bg-slate-950 text-slate-100">
             <h1 className="mb-4 text-2xl pt-2 pl-3 font-semibold flex items-center gap-x-2 leading-relaxed">
               Midnight Train
                 <Tooltip content={TOOLTIP_TEXT.title}>
                    <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                 </Tooltip>
             </h1>
             <WeaviateStatus />

            {/* outermost div */}
            <div
               /* create grid; show 4 columns; gap 4px between grid items; min. 1 col. displayed; med. scr. = 2 cols; xl scr. = 4 cols.; min. row height 220  */
               className="grid grid-cols-3 gap-1" >

               {/* Image gallery of crystal images */}
               <section className="sticky top-4 col-start-1 row-span-3 h-[calc(100vh-22rem)] min-h-0 rounded-xl bg-white p-3 flex flex-col">
                 <h2 className="shrink-0 text-lg text-black"> Image Gallery (click an image)
                   <Tooltip content={TOOLTIP_TEXT.gallery}>
                     <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                   </Tooltip>
                 </h2>

                 <div className="min-h-0 flex-1">
                   <ImageGallery imageGalleryData={imageFiles} />
                 </div>
              </section>

               {/* Force directed graph showing nearest neighbors for feature vectors from the db. */}
               <section className="row-span-1 col-start-2 col-span-2 bg-slate-900/60 rounded-xl p-4">
                 <h2 className="flex items-center gap-2 mb-2 text-lg font-medium">Force directed graph (drag circles)
                    <Tooltip content={TOOLTIP_TEXT.force}>
                       <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>

                    <Button onClick={handleClearGraph} >Clear FDG</Button>
                    <Button onClick={() => fdgRef.current?.copySvg()}> Copy vector </Button>
                    <Button onClick={() => fdgRef.current?.copyPng()}> Copy bitmap </Button>
                    <Tooltip content={TOOLTIP_TEXT.buttons}>
                       <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>

                 </h2>
                 <GraphForceDirected nodes={Array.from(graphNodes.values())} links={graphEdges}
                                     width={900} height={400} ref={fdgRef} />
               </section>

               {/* Kmeans, PCA scatter plot: spans 2 columns on xl */}
               <section className="col-start-2 row-span-1 bg-slate-900/60 rounded-xl p-4">
                 <h2 className="mb-2 text-lg font-medium">Kmeans/PCA scatter plot (click a circle)
                    <Tooltip content={TOOLTIP_TEXT.kmeans}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <Button onClick={() => gskRef.current?.copySvg()}> Copy vector </Button>
                    <Button onClick={() => gskRef.current?.copyPng()}> Copy bitmap </Button>
                 </h2>

                 <GraphScatterPCAKmeans data={PCAkmeansData} ref={gskRef} />
               </section>

               {/* Entropy scatter plot: spans 2 columns on xl */}
               <section className="col-start-3 row-span-1 bg-slate-900/60 rounded-xl p-4">
                 <h2 className="mb-2 text-lg font-medium">Entropy scatter plot (click a circle)
                    <Tooltip content={TOOLTIP_TEXT.entropy}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <Button onClick={() => entRef.current?.copySvg()}> Copy vector </Button>
                    <Button onClick={() => entRef.current?.copyPng()}> Copy bitmap </Button>
                 </h2>
                 <GraphScatterEntropy data={entropyData} ref={entRef} />
               </section>

               {/* Parallel Coordinates plot: spans 2 columns on xl */}
               <section className="col-start-2 col-span-2 row-span-1  bg-slate-900/60 rounded-xl p-4">
                 <h2 className="mb-2 text-lg font-medium">Parallel Coordinates plot
                    <Tooltip content={TOOLTIP_TEXT.parallelcoordinates}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <Button onClick={() => parRef.current?.copySvg()}> Copy vector </Button>
                    <Button onClick={() => parRef.current?.copyPng()}> Copy bitmap </Button>

                 </h2>

                 {/* loop through the number array and create checkboxes. */}
                 <div className="mb-3 flex flex-wrap gap-2">
                    {[0, 1, 2, 3].map(cluster => (
                       <Checkbox
                          key={cluster}
                          label={`Cluster ${cluster}`}
                          checked={visibleClusters.includes(cluster)}
                          onChange={() => toggleCluster(cluster)}
                       />
                    ))}
                 </div>

                 <GraphParallelCoordinates data={parallelcoordinatesData} visibleClusters={visibleClusters} ref={parRef} />
               </section>

               {/* CAM accordions */}
               <section className="col-start-2 row-span-1 bg-slate-900/60 text-white rounded-xl p-4">
                 <h2 className="mb-2 text-lg font-medium">CEX CAM accordion (click a image)
                    <Tooltip content={TOOLTIP_TEXT.accordionCEX}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <CamAccordion images={camImages} folder="CEX" title="slice position shown" />
                 </h2>

                 <h2 className="mb-2 text-lg font-medium">PG CAM accordion (click a image)
                    <Tooltip content={TOOLTIP_TEXT.accordionPG}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <CamAccordion images={camImages} folder="PG" title="slice position shown" />
                 </h2>
               </section>

               {/* Histogram and panel showing selected original image & its CAM */}
               <section className="col-start-3 row-span-1 bg-slate-900/60 text-white rounded-xl p-4">
                 <h2 className="mb-2 text-lg font-medium">Image histogram (hover for data)
                    <Tooltip content={TOOLTIP_TEXT.histogram}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                   <GraphHistogram />
                 </h2>

                 <h2 className="mb-2 text-lg font-medium">CAM & original image (drag the bar)
                    <Tooltip content={TOOLTIP_TEXT.slider}>
                        <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                    </Tooltip>
                    <ImageSlider />
                 </h2>

               </section>

               {/* Panel showing log messages:  bottom row, col 2 */}
               <div className="col-start-2 col-span-2 bg-slate-900/60 rounded-xl p-4">
                 <Button
                     onClick={toggleVisibility} >
                   {isVisible ? "Hide logs" : "Show logs"}
                 </Button>

                 {isVisible && (
                   <>
                   <h2 className="flex items-center gap-2 mb-2 text-lg font-medium">Message log.
                      <Tooltip content={TOOLTIP_TEXT.log}>
                         <span className="text-slate-400 cursor-help select-none"> ℹ️ </span>
                      </Tooltip>
                   </h2>
                   <LogPanel />
                   </>
                 )}
               </div>  {/* log message div */}

            </div>  {/* outermost div */}
          </main>
  );
}
