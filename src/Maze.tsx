import { useEffect, useState, useCallback } from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Cell {
  x: number;
  y: number;
  visited: boolean;
  walls: {
    top: boolean;
    right: boolean;
    bottom: boolean;
    left: boolean;
  };
}

const MAZE_SIZE = 15;

const initializeMaze = () => {
  const newMaze: Cell[][] = [];
  for (let y = 0; y < MAZE_SIZE; y++) {
    const row: Cell[] = [];
    for (let x = 0; x < MAZE_SIZE; x++) {
      row.push({
        x,
        y,
        visited: false,
        walls: { top: true, right: true, bottom: true, left: true },
      });
    }
    newMaze.push(row);
  }
  return newMaze;
};


function Maze() {
  const [isGenerating, setIsGenerating] = useState(true);
  const [time, setTime] = useState(0);
  const [gameWon, setGameWon] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (!gameWon) {
      interval = setInterval(() => {
        setTime(prevTime => prevTime + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameWon]);

  const handleNextRound = useCallback(() => {
    navigate('/Flip', { state: { round1Time: time } });
  }, [navigate, time]);

  const handleGameWon = () => {
    setGameWon(true);
  };
  const [maze, setMaze] = useState<Cell[][]>(initializeMaze());
  const [playerPos, setPlayerPos] = useState({ x: 0, y: 0 });
  const [showDialog, setShowDialog] = useState(false);

  // Async generator for animation
  const generateMazeAnimated = useCallback(async () => {
    setIsGenerating(true);
    const newMaze = initializeMaze();
    const stack: Cell[] = [];
    const startCell = newMaze[0][0];
    startCell.visited = true;
    stack.push(startCell);

    // Initial render
    setMaze([...newMaze]);

    // Helper to force update
    const updateMazeState = () => {
      setMaze(newMaze.map(row => row.map(cell => ({ ...cell }))));
    };

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const neighbors = getUnvisitedNeighbors(current, newMaze);

      if (neighbors.length === 0) {
        stack.pop();
      } else {
        const next = neighbors[Math.floor(Math.random() * neighbors.length)];
        removeWalls(current, next);
        next.visited = true;
        stack.push(next);

        // Use a small delay to animate the carving
        // We batch updates slightly or just run it per step. 15x15 is small (225 cells).
        // 10ms * 225 = 2.25s total generation time roughly.
        await new Promise(resolve => setTimeout(resolve, 5));
        updateMazeState();
      }
    }

    // Ensure final state is clean
    newMaze.forEach(row => row.forEach(cell => cell.visited = false));
    updateMazeState();
    setIsGenerating(false);
  }, []);

  const getUnvisitedNeighbors = (cell: Cell, maze: Cell[][]) => {
    const neighbors: Cell[] = [];
    const { x, y } = cell;

    if (y > 0 && !maze[y - 1][x].visited) neighbors.push(maze[y - 1][x]);
    if (x < MAZE_SIZE - 1 && !maze[y][x + 1].visited) neighbors.push(maze[y][x + 1]);
    if (y < MAZE_SIZE - 1 && !maze[y + 1][x].visited) neighbors.push(maze[y + 1][x]);
    if (x > 0 && !maze[y][x - 1].visited) neighbors.push(maze[y][x - 1]);

    return neighbors;
  };

  const removeWalls = (current: Cell, next: Cell) => {
    const dx = next.x - current.x;
    const dy = next.y - current.y;

    if (dx === 1) {
      current.walls.right = false;
      next.walls.left = false;
    } else if (dx === -1) {
      current.walls.left = false;
      next.walls.right = false;
    } else if (dy === 1) {
      current.walls.bottom = false;
      next.walls.top = false;
    } else if (dy === -1) {
      current.walls.top = false;
      next.walls.bottom = false;
    }
  };

  const movePlayer = useCallback((direction: 'up' | 'right' | 'down' | 'left') => {
    if (gameWon || isGenerating || !maze.length) return;

    const currentCell = maze[playerPos.y][playerPos.x];
    let newPos = { ...playerPos };

    switch (direction) {
      case 'up':
        if (!currentCell.walls.top && playerPos.y > 0) newPos.y--;
        break;
      case 'right':
        if (!currentCell.walls.right && playerPos.x < MAZE_SIZE - 1) newPos.x++;
        break;
      case 'down':
        if (!currentCell.walls.bottom && playerPos.y < MAZE_SIZE - 1) newPos.y++;
        break;
      case 'left':
        if (!currentCell.walls.left && playerPos.x > 0) newPos.x--;
        break;
    }

    if (newPos.x !== playerPos.x || newPos.y !== playerPos.y) {
      setPlayerPos(newPos);

      if (newPos.x === MAZE_SIZE - 1 && newPos.y === MAZE_SIZE - 1) {
        setGameWon(true);
        setShowDialog(true);
        handleGameWon();
      }
    }
  }, [gameWon, isGenerating, maze, playerPos]);

  const [activeKey, setActiveKey] = useState<string | null>(null);

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (isGenerating) return;
    // Prevent default scrolling for arrow keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }

    setActiveKey(e.key);

    switch (e.key) {
      case 'ArrowUp':
        movePlayer('right');
        break;
      case 'ArrowRight':
        movePlayer('down');
        break;
      case 'ArrowDown':
        movePlayer('left');
        break;
      case 'ArrowLeft':
        movePlayer('up');
        break;
    }
  }, [movePlayer, isGenerating]);

  const handleKeyUp = useCallback(() => {
    setActiveKey(null);
  }, []);

  // Initialization effect
  useEffect(() => {
    generateMazeAnimated();
    setPlayerPos({ x: 0, y: 0 });
    setGameWon(false);
    setShowDialog(false);
    setTime(0);
  }, [generateMazeAnimated]); // Removed setTime dependency to avoid loop

  // Keyboard event effect
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyPress, handleKeyUp]);

  return (
    <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-between p-4 font-mono overflow-hidden">

      {/* Header / Stats */}
      <div className="flex-none w-full max-w-4xl flex justify-between items-center bg-slate-900/50 backdrop-blur-sm p-3 rounded-xl border border-slate-800 shadow-lg shrink-0">
        <div className="flex items-center gap-4">
          <div className="text-cyan-400 font-bold text-lg md:text-xl">MAZE PROTCOL</div>
        </div>
        <div className="text-2xl md:text-3xl font-bold font-mono text-cyan-500 shadow-cyan-500/20 drop-shadow-md">
          {Math.floor(time / 60).toString().padStart(2, '0')}:
          {(time % 60).toString().padStart(2, '0')}
        </div>
      </div>

      <div className="flex-none my-2 text-center shrink-0">
        <span className='inline-block px-4 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-xs md:text-sm font-bold tracking-wider'>
          ⚠ SYSTEM ALERT: INPUT DEVICE MALFUNCTION
        </span>
      </div>

      {/* Maze Container - Flex Grow to take available space */}
      <div className="flex-1 min-h-0 flex items-center justify-center w-full max-w-4xl py-2">
        <div className="relative aspect-square h-full max-h-full bg-slate-900/80 rounded-xl shadow-[0_0_50px_-12px_rgba(6,182,212,0.25)] border border-slate-700 backdrop-blur-md p-1">
          {/* Grid */}
          <div
            className="grid gap-0 h-full w-full transition-opacity duration-500"
            style={{
              gridTemplateColumns: `repeat(${MAZE_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${MAZE_SIZE}, 1fr)`,
              opacity: isGenerating ? 0.7 : 1
            }}
          >
            {maze.map((row, y) =>
              row.map((cell, x) => (
                <div
                  key={`${x}-${y}`}
                  className="relative box-border"
                  style={{
                    borderTop: cell.walls.top ? '2px solid rgba(34, 211, 238, 0.3)' : 'none',
                    borderRight: cell.walls.right ? '2px solid rgba(34, 211, 238, 0.3)' : 'none',
                    borderBottom: cell.walls.bottom ? '2px solid rgba(34, 211, 238, 0.3)' : 'none',
                    borderLeft: cell.walls.left ? '2px solid rgba(34, 211, 238, 0.3)' : 'none',
                  }}
                >
                  {/* Player */}
                  {playerPos.x === x && playerPos.y === y && (
                    <div className="absolute inset-0 flex items-center justify-center z-10 p-[10%]">
                      <div className="w-full h-full bg-fuchsia-500 rounded-full shadow-[0_0_15px_4px_rgba(217,70,239,0.6)] animate-pulse transition-all duration-200" />
                    </div>
                  )}

                  {/* Goal */}
                  {x === MAZE_SIZE - 1 && y === MAZE_SIZE - 1 && (
                    <div className="absolute inset-0 flex items-center justify-center text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)] p-[10%]">
                      <Trophy className="w-full h-full" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Generating Overlay */}
          {isGenerating && (
            <div className="absolute inset-0 flex items-center justify-center bg-transparent z-20 pointer-events-none">
              <div className="text-cyan-400 font-bold text-lg animate-pulse tracking-widest text-center">INITIALIZING...</div>
            </div>
          )}
        </div>
      </div>

      {/* Controls Help */}
      <div className="flex-none mt-4 flex gap-4 opacity-50 hover:opacity-100 transition-opacity shrink-0">
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => movePlayer('right')}
            className={`p-2 rounded-lg border transition-all active:scale-95 shadow-lg ${activeKey === 'ArrowUp'
                ? 'bg-slate-700 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.6)] text-white scale-95'
                : 'bg-slate-800 text-cyan-400 border-slate-700 hover:bg-slate-700 hover:border-cyan-500/50'
              }`}
          >
            <ArrowUp size={20} />
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => movePlayer('up')}
              className={`p-2 rounded-lg border transition-all active:scale-95 shadow-lg ${activeKey === 'ArrowLeft'
                  ? 'bg-slate-700 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.6)] text-white scale-95'
                  : 'bg-slate-800 text-cyan-400 border-slate-700 hover:bg-slate-700 hover:border-cyan-500/50'
                }`}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              onClick={() => movePlayer('left')}
              className={`p-2 rounded-lg border transition-all active:scale-95 shadow-lg ${activeKey === 'ArrowDown'
                  ? 'bg-slate-700 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.6)] text-white scale-95'
                  : 'bg-slate-800 text-cyan-400 border-slate-700 hover:bg-slate-700 hover:border-cyan-500/50'
                }`}
            >
              <ArrowDown size={20} />
            </button>
            <button
              onClick={() => movePlayer('down')}
              className={`p-2 rounded-lg border transition-all active:scale-95 shadow-lg ${activeKey === 'ArrowRight'
                  ? 'bg-slate-700 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.6)] text-white scale-95'
                  : 'bg-slate-800 text-cyan-400 border-slate-700 hover:bg-slate-700 hover:border-cyan-500/50'
                }`}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {showDialog && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-300">
          <div className="bg-slate-900 p-8 rounded-2xl shadow-[0_0_50px_rgba(34,211,238,0.2)] border border-cyan-500/30 text-center max-w-sm w-full transform scale-100">
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-4">ACCESS GRANTED</h2>
            <p className="text-slate-300 text-lg mb-8">Decryption Key Fragment: <span className="text-white font-mono text-xl font-bold">9</span></p>
            <button
              onClick={handleNextRound}
              className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-[0_0_20px_rgba(8,145,178,0.4)] transition-all transform hover:scale-[1.02]"
            >
              PROCEED TO LEVEL 2
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maze;
