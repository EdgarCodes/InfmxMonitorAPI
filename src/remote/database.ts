import * as fs from 'fs';
import * as odbc from 'odbc'; 

export async function getDBConnection(server: string, infmxServer: string, database: string, ): Promise<odbc.Connection> {
    const password = fs.readFileSync('/etc/secrets/app/informix', 'utf8');
    let parsedInformix = JSON.parse(password);
    const connString = `Driver=/app/connect450FC11/lib/cli/iclit09b.so;Database=${database};Host=${server};Server=${infmxServer};Service=23301;Protocol=onsoctcp;UID=informix;PWD=${parsedInformix.password.trim()};CLIENT_LOCALE=en_US.UTF8;DB_LOCALE=en_US.UTF8;TranslationDLL=/app/connect450FC11/lib/cli/esql/igo4a304.so;`;
    console.log(connString)
    const connection = await odbc.connect(connString);
    return connection
} 