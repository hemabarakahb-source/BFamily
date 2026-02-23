import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FamilyMember, TreeLink, TreeNode } from '../types';

interface FamilyTreeProps {
  data: FamilyMember;
  onNodeClick: (member: FamilyMember) => void;
}

const FamilyTree: React.FC<FamilyTreeProps> = ({ data, onNodeClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Handle Resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    window.addEventListener('resize', updateDimensions);
    updateDimensions();

    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Initialize SVG and Zoom (Runs once)
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    
    // Create wrapper for zoom if not exists
    let g = svg.select<SVGGElement>('g.zoom-layer');
    if (g.empty()) {
       g = svg.append('g').attr('class', 'zoom-layer');
       // Add defs for filters
       const defs = svg.append("defs");
       const filter = defs.append("filter")
          .attr("id", "card-shadow")
          .attr("x", "-50%")
          .attr("y", "-50%")
          .attr("width", "200%")
          .attr("height", "200%");
        
        filter.append("feGaussianBlur")
          .attr("in", "SourceAlpha")
          .attr("stdDeviation", 4)
          .attr("result", "blur");
        
        filter.append("feOffset")
          .attr("in", "blur")
          .attr("dx", 0)
          .attr("dy", 4)
          .attr("result", "offsetBlur");

        const feMerge = filter.append("feMerge");
        feMerge.append("feMergeNode").attr("in", "offsetBlur");
        feMerge.append("feMergeNode").attr("in", "SourceGraphic");
    }

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 2])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom)
       .on("dblclick.zoom", null); // Disable dblclick zoom

  }, []); // Empty deps, run once to setup

  // Update Tree Data with Transitions
  useEffect(() => {
    if (!dimensions.width || !dimensions.height || !data) return;

    const margin = { top: 100, right: 20, bottom: 80, left: 20 };
    const width = dimensions.width - margin.left - margin.right;
    
    // SVG & Group Selection
    const svg = d3.select(svgRef.current);
    const g = svg.select<SVGGElement>('g.zoom-layer');

    // Hierarchy & Layout
    const root = d3.hierarchy<FamilyMember>(data);
    const treeLayout = d3.tree<FamilyMember>().nodeSize([200, 240]);
    treeLayout(root);

    // Center the tree initially if not zoomed? 
    // For smoothness, we generally don't want to reset zoom on every update, so we rely on the existing transform of 'g'.
    // If it's the very first render, we could center it, but doing that reactively is tricky.
    // We'll assume the user pans/zooms themselves, but we translate the root to center-ish.
    
    // Calculate global transition
    const t = d3.transition().duration(750).ease(d3.easeCubicOut) as unknown as d3.Transition<any, any, any, any>;

    // --- LINKS ---
    const links = root.links();
    
    // Path generator
    const diagonal = (d: any) => {
        const startX = d.source.x;
        const startY = d.source.y + 60;
        const endX = d.target.x;
        const endY = d.target.y - 60;
        return `M${startX},${startY} C${startX},${(startY + endY) / 2} ${endX},${(startY + endY) / 2} ${endX},${endY}`;
    };

    const linkSelection = g.selectAll<SVGPathElement, d3.HierarchyPointLink<FamilyMember>>('.link')
       .data(links, (d) => `${d.source.data.id}-${d.target.data.id}`);

    // JOIN
    linkSelection.join(
      enter => enter.insert('path', 'g') // Insert before nodes (g elements)
        .attr('class', 'link')
        .attr('fill', 'none')
        .attr('stroke', '#EAB308')
        .attr('stroke-width', 2)
        .attr('stroke-opacity', 0)
        .attr('d', diagonal) // Start at final position for simplicity in this version
        .call(enter => enter.transition(t).attr('stroke-opacity', 0.6)),
      update => update.call(update => update.transition(t).attr('d', diagonal)),
      exit => exit.call(exit => exit.transition(t).attr('stroke-opacity', 0).remove())
    );

    // --- NODES ---
    const nodes = root.descendants();
    const nodeSelection = g.selectAll<SVGGElement, d3.HierarchyPointNode<FamilyMember>>('.node')
       .data(nodes, (d) => d.data.id);

    // Enter selection
    const nodeEnter = nodeSelection.enter().append('g')
       .attr('class', 'node cursor-pointer group')
       .attr('transform', (d) => `translate(${d.x},${d.y})`) // Start at final pos to avoid jumping from 0,0
       .attr('opacity', 0)
       .on('click', (event, d) => {
          const memberWithGeneration = { ...d.data, generation: d.depth + 1 };
          onNodeClick(memberWithGeneration);
       });

    // Content for nodes (Rect, Image, Text)
    // We append these to 'nodeEnter' so they exist for new nodes.
    
    const cardSize = 120;
    const halfSize = cardSize / 2;
    const borderRadius = 16;
    
    // Card Background
    nodeEnter.append('rect')
      .attr('width', cardSize)
      .attr('height', cardSize)
      .attr('x', -halfSize)
      .attr('y', -halfSize)
      .attr('rx', borderRadius)
      .attr('ry', borderRadius)
      .attr('fill', '#1e293b')
      .attr('stroke', '#EAB308')
      .attr('stroke-width', 3)
      .style("filter", "url(#card-shadow)")
      .attr('class', 'transition-all duration-300 group-hover:stroke-white group-hover:scale-105');

    // Clip Path Group
    const clipGroup = nodeEnter.append('g');

    // Name (English)
    nodeEnter.append('text')
      .attr('class', 'name-en')
      .attr('dy', 85)
      .attr('text-anchor', 'middle')
      .style('font-family', 'Cinzel, serif')
      .style('font-size', '16px')
      .style('font-weight', 'bold')
      .style('fill', '#f1f5f9')
      .style('text-shadow', '0 2px 4px rgba(0,0,0,0.9)');

    // Name (Arabic)
    nodeEnter.append('text')
      .attr('class', 'name-ar')
      .attr('dy', 108)
      .attr('text-anchor', 'middle')
      .style('font-family', 'Amiri, serif')
      .style('font-size', '18px')
      .style('fill', '#fbbf24');

    // Transition Enter to visible
    nodeEnter.transition(t)
      .attr('opacity', 1);

    // Update selection (Merge enter and existing)
    const nodeUpdate = nodeSelection.merge(nodeEnter);

    // Move to new position
    nodeUpdate.transition(t)
      .attr('transform', (d) => `translate(${d.x},${d.y})`)
      .attr('opacity', 1);

    // Update Content (In case name/photo/partners changed)
    nodeUpdate.each(function(d) {
        const group = d3.select(this);
        
        // Update Names
        group.select('.name-en').text(d.data.name);
        group.select('.name-ar').text(d.data.arabicName || '');

        // Update Image
        const imgSize = cardSize - 6;
        const imgOffset = -(imgSize / 2);
        const imgRadius = borderRadius - 2;
        
        // Clear previous image/placeholder/partners
        // We need to manage these carefully to avoid duplicates.
        // A simple strategy: remove image/placeholder and re-append.
        group.selectAll('image').remove();
        group.selectAll('text.placeholder').remove();
        group.selectAll('clipPath').remove();
        group.selectAll('text.partner').remove();

        // Re-append Image or Placeholder
        if (d.data.photoUrl) {
            group.append('clipPath')
                .attr('id', `clip-${d.data.id}`)
                .append('rect')
                .attr('width', imgSize)
                .attr('height', imgSize)
                .attr('x', imgOffset)
                .attr('y', imgOffset)
                .attr('rx', imgRadius)
                .attr('ry', imgRadius);

            group.append('image')
                .attr('xlink:href', d.data.photoUrl)
                .attr('x', imgOffset)
                .attr('y', imgOffset)
                .attr('width', imgSize)
                .attr('height', imgSize)
                .attr('clip-path', `url(#clip-${d.data.id})`)
                .attr('preserveAspectRatio', 'xMidYMid slice')
                // Insert before the rect border? No, image is on top of rect fill but below border if we want border on top.
                // Current DOM order: Rect -> Clip -> Image -> Text. Image is on top of rect.
                .lower() // Send to bottom
                .raise() // Bring above rect?
                // Actually in SVG order matters. We want Rect (Background) < Image < Text.
                // We appended Rect first. Then we are appending Image now. It will be on top.
                 // However, we want the rect's STROKE to be on top of the image if possible.
                 // But SVG stroke is part of Rect.
                 // We can make the image slightly smaller (done via imgSize = cardSize - 6) so the border shows.
                ;
        } else {
             group.append('text')
                .attr('class', 'placeholder')
                .attr('dy', '.35em')
                .attr('text-anchor', 'middle')
                .style('font-family', 'Amiri, serif')
                .style('font-size', '40px')
                .style('fill', '#475569')
                .text(d.data.name.charAt(0));
        }

        // Re-append Partners
        if (d.data.partners && d.data.partners.length > 0) {
            d.data.partners.forEach((partner, i) => {
                group.append('text')
                    .attr('class', 'partner')
                    .attr('dy', 132 + (i * 18))
                    .attr('text-anchor', 'middle')
                    .style('font-family', 'Amiri, serif')
                    .style('font-size', '14px')
                    .style('fill', '#f87171')
                    .text(`❤️ ${partner}`);
            });
        }
    });

    // Exit selection
    nodeSelection.exit()
       .transition(t)
       .attr('opacity', 0)
       .remove();

  }, [data, dimensions, onNodeClick]);

  return (
    <div ref={containerRef} className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] bg-slate-900 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none bg-gradient-to-b from-slate-900/50 via-transparent to-slate-900/50 z-0"></div>
        <svg ref={svgRef} className="w-full h-full relative z-10 cursor-move"></svg>
    </div>
  );
};

export default FamilyTree;