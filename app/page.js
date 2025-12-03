'use client';
import React, { useState, useRef, useEffect } from 'react';

import { GRID_COLUMNS, GRID_GAP, MIN_BOX_SIZE } from './helper/constant';

const GridLayoutSystem = () => {
  const [boxes, setBoxes] = useState([
    { id: 1, col: 0, row: 0, width: 2, height: 2, color: 'bg-blue-500' },
    { id: 2, col: 3, row: 0, width: 3, height: 1, color: 'bg-green-500' },
    { id: 3, col: 7, row: 0, width: 2, height: 3, color: 'bg-purple-500' },
    { id: 4, col: 0, row: 2, width: 2, height: 1, color: 'bg-red-500' },
  ]);
  
  const [selectedBox, setSelectedBox] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ width: 0, height: 0 });
  const gridRef = useRef(null);
  const [cellSize, setCellSize] = useState(0);

  // Calculate cell size based on container width
  useEffect(() => {
    const updateCellSize = () => {
      if (gridRef.current) {
        const width = gridRef.current.offsetWidth;
        const size = (width - (GRID_COLUMNS - 1) * GRID_GAP) / GRID_COLUMNS;
        setCellSize(size);
      }
    };
    
    updateCellSize();
    window.addEventListener('resize', updateCellSize);
    return () => window.removeEventListener('resize', updateCellSize);
  }, []);

  // Convert grid position to pixels
  const gridToPixels = (col, row) => ({
    x: col * (cellSize + GRID_GAP),
    y: row * (cellSize + GRID_GAP)
  });

  // Convert pixels to grid position
  const pixelsToGrid = (x, y) => {
    const col = Math.round(x / (cellSize + GRID_GAP));
    const row = Math.round(y / (cellSize + GRID_GAP));
    return { 
      col: Math.max(0, Math.min(col, GRID_COLUMNS - 1)), 
      row: Math.max(0, row) 
    };
  };

  // Handle box selection
  const handleBoxClick = (e, box) => {
    e.stopPropagation();
    if (selectedBox?.id === box.id) return;
    
    setSelectedBox({
      ...box,
      absoluteX: gridToPixels(box.col, box.row).x,
      absoluteY: gridToPixels(box.col, box.row).y,
      absoluteWidth: box.width * cellSize + (box.width - 1) * GRID_GAP,
      absoluteHeight: box.height * cellSize + (box.height - 1) * GRID_GAP
    });
  };

  // Handle deselection
  const handleDeselect = () => {
    if (!selectedBox) return;
    
    // Calculate grid position from absolute position
    const gridPos = pixelsToGrid(selectedBox.absoluteX, selectedBox.absoluteY);
    
    // Calculate width and height in grid cells
    const width = Math.max(1, Math.round(selectedBox.absoluteWidth / (cellSize + GRID_GAP)));
    const height = Math.max(1, Math.round(selectedBox.absoluteHeight / (cellSize + GRID_GAP)));
    
    // Update box with new grid position
    setBoxes(boxes.map(box => 
      box.id === selectedBox.id 
        ? { ...box, col: gridPos.col, row: gridPos.row, width, height }
        : box
    ));
    
    setSelectedBox(null);
  };

  // Handle drag start
  const handleDragStart = (e) => {
    if (!selectedBox) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - selectedBox.absoluteX,
      y: e.clientY - selectedBox.absoluteY
    });
  };

  // Handle drag move
  const handleDragMove = (e) => {
    if (!isDragging || !selectedBox) return;
    
    const gridRect = gridRef.current.getBoundingClientRect();
    const newX = Math.max(0, e.clientX - gridRect.left - dragStart.x);
    const newY = Math.max(0, e.clientY - gridRect.top - dragStart.y);
    
    setSelectedBox({
      ...selectedBox,
      absoluteX: newX,
      absoluteY: newY
    });
  };

  // Handle resize start
  const handleResizeStart = (e) => {
    if (!selectedBox) return;
    e.stopPropagation();
    e.preventDefault();
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: selectedBox.absoluteWidth,
      height: selectedBox.absoluteHeight
    });
  };

  // Handle resize move
  const handleResizeMove = (e) => {
    if (!isResizing || !selectedBox) return;
    
    const deltaX = e.clientX - resizeStart.x;
    const deltaY = e.clientY - resizeStart.y;
    
    const newWidth = Math.max(MIN_BOX_SIZE, resizeStart.width + deltaX);
    const newHeight = Math.max(MIN_BOX_SIZE, resizeStart.height + deltaY);
    
    setSelectedBox({
      ...selectedBox,
      absoluteWidth: newWidth,
      absoluteHeight: newHeight
    });
  };

  // Handle mouse up
  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  // Global mouse event listeners
  useEffect(() => {
    const handleMove = (e) => {
      handleDragMove(e);
      handleResizeMove(e);
    };
    
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, selectedBox]);

  // Calculate grid height based on max row
  const maxRow = Math.max(
    ...boxes.map(box => box.row + box.height),
    selectedBox ? Math.ceil((selectedBox.absoluteY + selectedBox.absoluteHeight) / (cellSize + GRID_GAP)) : 0,
    5 // Minimum rows
  );

  return (
    <div className="w-full h-screen bg-gray-100 p-8 overflow-auto">
      <div className="max-w-6xl mx-auto">
        <div className="mb-4 bg-white p-4 rounded-lg shadow">
          <h1 className="text-2xl font-bold mb-2">Dynamic Grid Layout System</h1>
          <p className="text-gray-600 text-sm">
            Click to select a box, drag to move, resize from bottom-right corner. 
            Click outside to snap back to grid.
          </p>
          {selectedBox && (
            <div className="mt-2 text-sm text-blue-600">
              Selected Box #{selectedBox.id} - Position: ({Math.round(selectedBox.absoluteX)}px, {Math.round(selectedBox.absoluteY)}px)
            </div>
          )}
        </div>

        <div 
          ref={gridRef}
          className="relative bg-white rounded-lg shadow-lg p-4"
          style={{ 
            minHeight: `${maxRow * cellSize + (maxRow - 1) * GRID_GAP + 32}px`
          }}
          onClick={handleDeselect}
        >
          {/* Grid background */}
          <div className="absolute inset-4 pointer-events-none">
            {Array.from({ length: maxRow }).map((_, rowIndex) => (
              <div key={`row-${rowIndex}`} className="flex gap-2 mb-2">
                {Array.from({ length: GRID_COLUMNS }).map((_, colIndex) => (
                  <div
                    key={`cell-${rowIndex}-${colIndex}`}
                    className="border border-gray-200 rounded"
                    style={{
                      width: `${cellSize}px`,
                      height: `${cellSize}px`
                    }}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Render unselected boxes */}
          {boxes.filter(box => !selectedBox || selectedBox.id !== box.id).map(box => {
            const pos = gridToPixels(box.col, box.row);
            const width = box.width * cellSize + (box.width - 1) * GRID_GAP;
            const height = box.height * cellSize + (box.height - 1) * GRID_GAP;

            return (
              <div
                key={box.id}
                className={`absolute ${box.color} rounded-lg shadow-md cursor-pointer 
                           transition-all duration-200 hover:shadow-xl hover:scale-105
                           flex items-center justify-center text-white font-bold`}
                style={{
                  left: `${pos.x + 16}px`,
                  top: `${pos.y + 16}px`,
                  width: `${width}px`,
                  height: `${height}px`
                }}
                onClick={(e) => handleBoxClick(e, box)}
              >
                Box {box.id}
              </div>
            );
          })}

          {/* Render selected box (absolute positioning) */}
          {selectedBox && cellSize > 0 && (
            <div
              className={`absolute ${selectedBox.color} rounded-lg shadow-2xl 
                         flex items-center justify-center text-white font-bold
                         ring-4 ring-yellow-400 cursor-move`}
              style={{
                left: `${selectedBox.absoluteX + 16}px`,
                top: `${selectedBox.absoluteY + 16}px`,
                width: `${selectedBox.absoluteWidth}px`,
                height: `${selectedBox.absoluteHeight}px`,
                zIndex: 1000
              }}
              onMouseDown={handleDragStart}
            >
              <span>Box {selectedBox.id}</span>
              
              {/* Resize handle */}
              <div
                className="absolute bottom-0 right-0 w-4 h-4 bg-yellow-400 
                           rounded-tl cursor-nwse-resize hover:bg-yellow-500"
                onMouseDown={handleResizeStart}
              />
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-4 bg-white p-4 rounded-lg shadow text-sm text-gray-600">
          <h3 className="font-semibold mb-2">Instructions:</h3>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Select:</strong> Click on any box to select it</li>
            <li><strong>Move:</strong> Drag the selected box to reposition it freely</li>
            <li><strong>Resize:</strong> Drag the yellow corner handle to resize</li>
            <li><strong>Deselect:</strong> Click outside the box to snap it back to the grid</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default GridLayoutSystem;