import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { activatedStrategies } = body;

    if (!activatedStrategies || !Array.isArray(activatedStrategies) || activatedStrategies.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No activated strategies provided' },
        { status: 400 }
      );
    }

    // Path to Python script
    // process.cwd() in Next.js API routes points to nextjs-frontend directory
    // So we need to go up one level to reach the project root
    const scriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'compare_and_activate_strategies.py'
    );

    // Check if script exists
    if (!fs.existsSync(scriptPath)) {
      console.error(`Script not found at: ${scriptPath}`);
      console.error(`Current working directory: ${process.cwd()}`);
      return NextResponse.json(
        { 
          success: false, 
          error: `Strategy comparison script not found at: ${scriptPath}` 
        },
        { status: 500 }
      );
    }

    // Spawn Python process
    const pythonProcess = spawn('python3', [
      scriptPath,
      ...activatedStrategies
    ], {
      cwd: path.join(process.cwd(), '..') // Set working directory to project root
    });

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    await new Promise<void>((resolve, reject) => {
      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Python script exited with code ${code}: ${stderr || stdout}`));
          return;
        }
        resolve();
      });

      pythonProcess.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });
    });

    // Clean stdout before parsing (remove any non-JSON output)
    const jsonStart = stdout.indexOf('{');
    const jsonEnd = stdout.lastIndexOf('}');
    let jsonString = stdout;
    
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      jsonString = stdout.substring(jsonStart, jsonEnd + 1);
    }

    // Parse JSON output
    let result;
    try {
      result = JSON.parse(jsonString);
    } catch {
      // If JSON parsing fails, try to extract error message
      const errorMatch = stdout.match(/"error":\s*"([^"]+)"/);
      const errorMsg = errorMatch ? errorMatch[1] : `Invalid JSON response: ${stdout.substring(0, 200)}`;
      throw new Error(errorMsg);
    }

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Strategy comparison failed' },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error comparing strategies:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      },
      { status: 500 }
    );
  }
}

