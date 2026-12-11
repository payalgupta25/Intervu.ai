import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
} from "@xyflow/react";

import dagre from "@dagrejs/dagre";

import "@xyflow/react/dist/style.css";
import "./KnowledgeGraph.css";

import { ArrowLeft } from "lucide-react";


/* =========================
   TREE → REACT FLOW
========================= */

function buildGraph(data) {
  const nodes = [];
  const edges = [];

  let id = 0;

  function walk(node, parentId = null, depth = 0) {

    const currentId = `node-${id++}`;

    nodes.push({
      id: currentId,

      type: depth === 0
        ? "root"
        : node.children?.length
        ? "concept"
        : "leaf",

      data: {
        label: node.name,
      },

      position: {
        x: 0,
        y: 0,
      },
    });


    if (parentId) {
      edges.push({
        id: `edge-${parentId}-${currentId}`,

        source: parentId,
        target: currentId,

        type: "smoothstep",
      });
    }


    if (node.children) {

      node.children.forEach((child) => {

        const childNode =
          typeof child === "string"
            ? { name: child }
            : child;

        walk(childNode, currentId, depth + 1);

      });

    }
  }


  walk(data);


  /* =========================
     DAGRE LAYOUT
  ========================= */

  const graph = new dagre.graphlib.Graph();

  graph.setDefaultEdgeLabel(() => ({}));

  graph.setGraph({
    rankdir: "TB",
    ranksep: 90,
    nodesep: 50,
    marginx: 50,
    marginy: 50,
  });


  nodes.forEach((node) => {

    const width =
      node.type === "root"
        ? 180
        : node.type === "concept"
        ? 160
        : 130;

    const height =
      node.type === "root"
        ? 60
        : 48;

    graph.setNode(node.id, {
      width,
      height,
    });

  });


  edges.forEach((edge) => {

    graph.setEdge(
      edge.source,
      edge.target
    );

  });


  dagre.layout(graph);


  nodes.forEach((node) => {

    const position = graph.node(node.id);

    node.position = {
      x: position.x - 80,
      y: position.y - 30,
    };

  });


  return {
    nodes,
    edges,
  };
}


/* =========================
   CUSTOM NODE
========================= */

function RootNode({ data }) {

  return (
    <div className="kg-node kg-root-node">

      <Handle
        type="source"
        position={Position.Bottom}
      />

      {data.label}

    </div>
  );
}


function ConceptNode({ data }) {

  return (
    <div className="kg-node kg-concept-node">

      <Handle
        type="target"
        position={Position.Top}
      />

      <Handle
        type="source"
        position={Position.Bottom}
      />

      {data.label}

    </div>
  );
}


function LeafNode({ data }) {

  return (
    <div className="kg-node kg-leaf-node">

      <Handle
        type="target"
        position={Position.Top}
      />

      {data.label}

    </div>
  );
}


const nodeTypes = {
  root: RootNode,
  concept: ConceptNode,
  leaf: LeafNode,
};


/* =========================
   MAIN COMPONENT
========================= */

export default function KnowledgeGraph() {

  const { skill } = useParams();

  const navigate = useNavigate();

  const [graphData, setGraphData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  /* =========================
     FETCH
  ========================= */

  useEffect(() => {

    async function loadGraph() {

      try {

        const decodedSkill =
          decodeURIComponent(skill);

        const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
        const response = await fetch(
          `${API}/practice/knowledge-graph/${encodeURIComponent(
            decodedSkill
          )}`
        );


        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            result.detail || result.error || `Knowledge graph request failed (${response.status})`
          );
        }
        if (!result.knowledge_graph) {
          throw new Error("The backend returned no knowledge graph for this skill.");
        }


        setGraphData(
          result.knowledge_graph
        );


      } catch (err) {

        console.error(err);

        setError(err.message);

      } finally {

        setLoading(false);

      }

    }


    loadGraph();

  }, [skill]);


  /* =========================
     BUILD GRAPH
  ========================= */

  const graph = useMemo(() => {

    if (!graphData) {
      return {
        nodes: [],
        edges: [],
      };
    }


    return buildGraph({

      name:
        graphData.technology ||
        skill,

      children:
        graphData.concepts || [],

    });

  }, [graphData, skill]);


  /* =========================
     STATES
  ========================= */

  if (loading) {

    return (
      <div className="kg-page">

        <div className="kg-loading">
          Loading knowledge graph...
        </div>

      </div>
    );

  }


  if (error) {

    return (
      <div className="kg-page">

        <div className="kg-error">
          {error}
        </div>

      </div>
    );

  }


  /* =========================
     UI
  ========================= */

  return (

    <div className="kg-page">


      {/* HEADER */}

      <div className="kg-header">

        <button
          className="kg-back"
          onClick={() => navigate(-1)}
        >

          <ArrowLeft size={18} />

          Back

        </button>


        <div className="kg-title">

          <span>
            {graphData?.technology || skill}
          </span>

          <small>
            // knowledge graph
          </small>

        </div>

      </div>


      {/* GRAPH */}

      <ReactFlow

        nodes={graph.nodes}

        edges={graph.edges}

        nodeTypes={nodeTypes}

        fitView

        fitViewOptions={{
          padding: 0.25,
        }}

        nodesDraggable

        nodesConnectable={false}

        elementsSelectable

        minZoom={0.2}

        maxZoom={2}

      >

        <Background
          gap={24}
          size={1}
        />

        <Controls />

        <MiniMap />

      </ReactFlow>


    </div>

  );
}
