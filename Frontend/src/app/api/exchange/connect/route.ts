import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { apiKey, apiSecret, environment = 'DEMO' } = body;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'API Key and API Secret are required' },
        { status: 400 }
      );
    }

    // Path to the Python script
    const scriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'test_bybit_connection.py'
    );

    // Call Python script with API credentials
    return new Promise<NextResponse>((resolve) => {
      const pythonProcess = spawn('python3', [
        scriptPath,
        apiKey,
        apiSecret,
        environment
      ]);

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        try {
          if (stdout) {
            const result = JSON.parse(stdout.trim());
            if (result.success) {
              resolve(NextResponse.json(result, { status: 200 }));
            } else {
              resolve(NextResponse.json(result, { status: 400 }));
            }
          } else {
            resolve(NextResponse.json(
              { 
                error: 'Failed to connect to Bybit',
                details: stderr || 'Unknown error'
              },
              { status: 500 }
            ));
          }
        } catch {
          resolve(NextResponse.json(
            { 
              error: 'Failed to parse response from backend',
              details: stdout || stderr
            },
            { status: 500 }
          ));
        }
      });

      pythonProcess.on('error', (error) => {
        resolve(NextResponse.json(
          { 
            error: 'Failed to execute Python script',
            details: error.message,
            hint: 'Make sure Python 3 is installed and the script path is correct'
          },
          { status: 500 }
        ));
      });
    });

  } catch (error) {
    console.error('Connection error:', error);
    return NextResponse.json(
      { error: 'Failed to connect to Bybit. Please check your credentials and try again.' },
      { status: 500 }
    );
  }
}

