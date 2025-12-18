import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50', 10); // Increased default to 50

    const scriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'get_recent_orders.py'
    );

    let stdout = '';
    let stderr = '';

    const pythonProcess = spawn('python3', [
      scriptPath,
      limit.toString()
    ], {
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

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error fetching orders:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch orders';
    return NextResponse.json(
      { success: false, error: errorMessage, orders: [] },
      { status: 500 }
    );
  }
}
