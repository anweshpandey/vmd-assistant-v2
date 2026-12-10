// VMD command library shown in the Command Library view.
window.VMD_COMMANDS = [
  {
    id: 'resid-range',
    category: 'selections',
    title: 'Residue Sequence Range',
    syntax: 'resid <start> to <end>',
    example: 'set sel [atomselect top "resid 10 to 50"]',
    description: 'Selects atoms matching PDB sequence numbers 10 through 50.',
    tags: ['resid', 'range', 'pdb']
  },
  {
    id: 'serial-range',
    category: 'selections',
    title: 'Atom Serial Number Range',
    syntax: 'serial <start> to <end>',
    example: 'set sel [atomselect top "serial 4683 to 5231"]',
    description: 'Selects exact atom IDs matching columns 7-11 in the original PDB file.',
    tags: ['serial', 'atom id', 'pdb']
  },
  {
    id: 'index-range',
    category: 'selections',
    title: 'VMD Zero-Based Atom Index',
    syntax: 'index <start> to <end>',
    example: 'set sel [atomselect top "index 0 to 500"]',
    description: 'Selects atoms based on VMD zero-indexed array order (0 to N-1).',
    tags: ['index', 'zero-indexed']
  },
  {
    id: 'within-distance',
    category: 'selections',
    title: 'Distance Neighborhood',
    syntax: 'within <distance> of <selection>',
    example: 'set sel [atomselect top "resname LIG and within 5 of protein"]',
    description: 'Finds atoms within specified Angstrom radius of target molecule.',
    tags: ['within', 'distance', 'binding site']
  },
  {
    id: 'same-residue',
    category: 'selections',
    title: 'Complete Residues in Pocket',
    syntax: 'same residue as (<selection>)',
    example: 'set pocket [atomselect top "same residue as (within 5 of resname LIG)"]',
    description: 'Selects ALL atoms of residues that have at least one atom within 5Å.',
    tags: ['same residue as', 'pocket', 'binding site']
  },
  {
    id: 'rmsd-calc',
    category: 'trajectory',
    title: 'Calculate Structure RMSD',
    syntax: 'measure rmsd <sel1> <sel2>',
    example: 'set rmsd [measure rmsd $sel_frame $sel_ref]',
    description: 'Calculates Root Mean Square Deviation between two atom selections.',
    tags: ['rmsd', 'trajectory', 'measure']
  },
  {
    id: 'hbonds-calc',
    category: 'trajectory',
    title: 'Measure Hydrogen Bonds',
    syntax: 'measure hbonds <cutoff_dist> <cutoff_angle> <sel1> [<sel2>]',
    example: 'set hbonds [measure hbonds 3.0 20 $prot $wat]',
    description: 'Calculates hydrogen bonds with distance (<3.0Å) and angle (<20°) thresholds.',
    tags: ['hbonds', 'hydrogen bonds', 'measure']
  },
  {
    id: 'pbc-wrap',
    category: 'pbc',
    title: 'Periodic Boundary Wrapping',
    syntax: 'pbc wrap -all -compound fragment -center com -centersel "protein"',
    example: 'pbc wrap -all -compound fragment -center com -centersel "protein"',
    description: 'Re-wraps water/ions across periodic simulation box boundaries relative to protein COM.',
    tags: ['pbc', 'wrap', 'pbctools', 'boundary']
  },
  {
    id: 'pbc-box',
    category: 'pbc',
    title: 'Display Simulation Unit Cell Box',
    syntax: 'pbc box -color white -width 1.5',
    example: 'pbc box -color cyan -width 2.0',
    description: 'Draws a 3D bounding box indicating periodic boundary parameters.',
    tags: ['pbc', 'box', 'dimensions']
  },
  {
    id: 'tcl-frame-loop',
    category: 'tcl',
    title: 'Trajectory Frame Iteration Loop',
    syntax: 'for {set i 0} {$i < $num_frames} {incr i} { ... }',
    example: 'set num [molinfo top get numframes]\nfor {set i 0} {$i < $num} {incr i} {\n  $sel frame $i\n  $sel update\n}',
    description: 'Standard Tcl control loop for analyzing trajectory frame-by-frame.',
    tags: ['tcl', 'loop', 'trajectory', 'frames']
  },
  {
    id: 'tachyon-render',
    category: 'graphics',
    title: 'High-Resolution Tachyon Render',
    syntax: 'render Tachyon <filename> "<path_to_tachyon>" -res <width> <height>',
    example: 'render Tachyon render.dat "/usr/local/lib/vmd/tachyon_LINUXAMD64" -res 1920 1080 -format TARGA %s -o %s.tga',
    description: 'Executes high-quality Tachyon ray-tracer render engine with realistic shadows.',
    tags: ['render', 'tachyon', 'raytracing', 'hd']
  }
];
