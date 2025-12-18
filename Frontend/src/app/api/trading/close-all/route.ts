import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import { readFileSync, writeFileSync } from 'fs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const scriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'close_all_trades.py'
    );

    let stdout = '';
    let stderr = '';

    const pythonProcess = spawn('python3', [scriptPath], {
      cwd: path.join(process.cwd(), '..')
    });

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

    // Parse JSON from stdout
    const jsonStart = stdout.indexOf('{');
    const jsonEnd = stdout.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error('No valid JSON found in output');
    }

    const jsonString = stdout.substring(jsonStart, jsonEnd + 1);
    const result = JSON.parse(jsonString);

    // Update trading_config.json to set enabled: false
    try {
      const configPath = path.join(
        process.cwd(),
        '..',
        'Backend',
        'Connection',
        'trading_config.json'
      );
      const configContent = readFileSync(configPath, 'utf-8');
      const config = JSON.parse(configContent);
      config.enabled = false;
      config.last_updated = new Date().toISOString();
      writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error updating trading config:', error);
      // Don't fail the request if config update fails
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error closing positions:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to close positions';
    return NextResponse.json(
      { success: false, error: errorMessage, closed: 0 },
      { status: 500 }
    );
  }
}
