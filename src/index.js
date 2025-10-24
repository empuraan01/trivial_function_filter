#!/usr/bin/env node

/**
 * CLI tool for analyzing and filtering trivial functions from codebases
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeGraph, filterByImportance, getAnalysisStats } from './analyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Main CLI function
 */
async function main() {
  const args = process.argv.slice(2);
  
  // Parse command line arguments
  const options = parseArguments(args);

  if (options.help) {
    printHelp();
    process.exit(0);
  }

  try {
    // Read input JSON
    console.error('Reading input file...');
    const inputData = JSON.parse(fs.readFileSync(options.input, 'utf8'));
    
    if (!inputData.analysisData || !inputData.analysisData.graphNodes) {
      throw new Error('Invalid input format: expected { analysisData: { graphNodes: [...] } }');
    }

    const nodes = inputData.analysisData.graphNodes;
    console.error(`Found ${nodes.length} nodes to analyze`);

    // Analyze all nodes
    console.error('Analyzing nodes...');
    const analyzedNodes = analyzeGraph(nodes);
    console.error('Analysis complete!');

    // Get statistics
    const stats = getAnalysisStats(analyzedNodes);
    console.error('\n=== Analysis Statistics ===');
    console.error(`Total nodes: ${stats.totalNodes}`);
    console.error(`\nType distribution:`);
    Object.entries(stats.typeDistribution).forEach(([type, count]) => {
      console.error(`  ${type}: ${count}`);
    });
    console.error(`\nImportance levels:`);
    console.error(`  High (>=0.7): ${stats.importanceLevels.high}`);
    console.error(`  Medium (0.5-0.7): ${stats.importanceLevels.medium}`);
    console.error(`  Low (0.3-0.5): ${stats.importanceLevels.low}`);
    console.error(`  Trivial (<0.3): ${stats.importanceLevels.trivial}`);
    console.error(`\nScore statistics:`);
    console.error(`  Min: ${stats.scoreStats.min}`);
    console.error(`  Max: ${stats.scoreStats.max}`);
    console.error(`  Mean: ${stats.scoreStats.mean}`);
    console.error(`  Median: ${stats.scoreStats.median}`);

    // Prepare output based on format
    let output;
    if (options.format === 'enhanced') {
      // Enhanced JSON with importance scores added to each node
      output = {
        analysisData: {
          graphNodes: analyzedNodes.map(node => ({
            id: node.id,
            label: node.label,
            type: node.type,
            importance_score: node.importance_score,
            ...(options.includeAnalysis ? { analysis: node.analysis } : {}),
          })),
        },
        metadata: {
          analyzedAt: new Date().toISOString(),
          statistics: stats,
        },
      };
    } else if (options.format === 'filtered') {
      // Only nodes above threshold
      const filtered = filterByImportance(analyzedNodes, options.threshold);
      console.error(`\nFiltered to ${filtered.length} important nodes (threshold: ${options.threshold})`);
      output = {
        analysisData: {
          graphNodes: filtered.map(node => ({
            id: node.id,
            label: node.label,
            type: node.type,
            importance_score: node.importance_score,
            ...(options.includeAnalysis ? { analysis: node.analysis } : {}),
          })),
        },
        metadata: {
          analyzedAt: new Date().toISOString(),
          threshold: options.threshold,
          statistics: stats,
          filteredCount: filtered.length,
          originalCount: analyzedNodes.length,
        },
      };
    } else if (options.format === 'separated') {
      // Separate lists for trivial and important
      const important = filterByImportance(analyzedNodes, options.threshold);
      const trivial = analyzedNodes.filter(node => node.importance_score < options.threshold);
      console.error(`\nSeparated into ${important.length} important and ${trivial.length} trivial nodes`);
      output = {
        important: important.map(node => ({
          id: node.id,
          label: node.label,
          type: node.type,
          importance_score: node.importance_score,
        })),
        trivial: trivial.map(node => ({
          id: node.id,
          label: node.label,
          type: node.type,
          importance_score: node.importance_score,
        })),
        metadata: {
          analyzedAt: new Date().toISOString(),
          threshold: options.threshold,
          statistics: stats,
        },
      };
    }

    // Write output
    const outputPath = options.output || options.input.replace('.json', '-scored.json');
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
    console.error(`\nResults written to: ${outputPath}`);

    // Optionally print sample results
    if (options.showSamples) {
      printSampleResults(analyzedNodes);
    }

  } catch (error) {
    console.error('Error:', error.message);
    if (options.verbose) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

/**
 * Parse command line arguments
 */
function parseArguments(args) {
  const options = {
    input: null,
    output: null,
    format: 'enhanced',
    threshold: 0.5,
    includeAnalysis: false,
    showSamples: false,
    verbose: false,
    help: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '-h':
      case '--help':
        options.help = true;
        break;
      case '-i':
      case '--input':
        options.input = args[++i];
        break;
      case '-o':
      case '--output':
        options.output = args[++i];
        break;
      case '-f':
      case '--format':
        options.format = args[++i];
        break;
      case '-t':
      case '--threshold':
        options.threshold = parseFloat(args[++i]);
        break;
      case '-a':
      case '--include-analysis':
        options.includeAnalysis = true;
        break;
      case '-s':
      case '--show-samples':
        options.showSamples = true;
        break;
      case '-v':
      case '--verbose':
        options.verbose = true;
        break;
      default:
        if (!options.input && !arg.startsWith('-')) {
          options.input = arg;
        }
    }
  }

  // Default input if not specified
  if (!options.input) {
    options.input = path.join(process.cwd(), 'analysis-with-code.json');
  }

  return options;
}

/**
 * Print help message
 */
function printHelp() {
  console.log(`
Trivial Function Filter - Identify and filter utility functions from codebases

Usage: node src/index.js [options] [input-file]

Options:
  -h, --help                  Show this help message
  -i, --input <file>          Input JSON file (default: analysis-with-code.json)
  -o, --output <file>         Output file (default: input-scored.json)
  -f, --format <type>         Output format: enhanced, filtered, separated (default: enhanced)
                              - enhanced: Add importance_score to all nodes
                              - filtered: Only nodes above threshold
                              - separated: Separate important and trivial lists
  -t, --threshold <number>    Importance threshold 0-1 (default: 0.5)
  -a, --include-analysis      Include detailed analysis in output
  -s, --show-samples          Print sample results to console
  -v, --verbose               Verbose error output

Examples:
  node src/index.js analysis-with-code.json
  node src/index.js -i data.json -o results.json -f filtered -t 0.6
  node src/index.js --format separated --threshold 0.5 --show-samples
  `);
}

/**
 * Print sample results
 */
function printSampleResults(analyzedNodes) {
  console.error('\n=== Sample Results ===\n');
  
  // Show top 5 most important
  const sorted = [...analyzedNodes].sort((a, b) => b.importance_score - a.importance_score);
  
  console.error('Top 5 Most Important:');
  sorted.slice(0, 5).forEach((node, i) => {
    console.error(`${i + 1}. [${node.importance_score}] ${node.type}: ${node.label}`);
    if (node.analysis && node.analysis.scoreExplanation && node.analysis.scoreExplanation.length > 0) {
      console.error(`   Factors: ${node.analysis.scoreExplanation.slice(0, 3).join(', ')}`);
    }
  });

  console.error('\nTop 5 Most Trivial:');
  sorted.slice(-5).reverse().forEach((node, i) => {
    console.error(`${i + 1}. [${node.importance_score}] ${node.type}: ${node.label}`);
    if (node.analysis && node.analysis.scoreExplanation && node.analysis.scoreExplanation.length > 0) {
      console.error(`   Factors: ${node.analysis.scoreExplanation.slice(0, 3).join(', ')}`);
    }
  });
}

// Run the CLI
main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});

