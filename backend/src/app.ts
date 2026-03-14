import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './routes/authRoutes';
import accountRoutes from './routes/accountRoutes';
import adminRoutes from './routes/adminRoutes';
import spacesRoutes from './routes/spacesRoutes';
import conceptsRoutes from './routes/conceptsRoutes';
import listsRoutes from './routes/listsRoutes';
import actionsRoutes from './routes/actionsRoutes';

export const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use('/api', accountRoutes);
app.use('/api', adminRoutes);
app.use('/api', spacesRoutes);
app.use('/api', conceptsRoutes);
app.use('/api', listsRoutes);
app.use('/api', actionsRoutes);

const apidocsPath = path.join(__dirname, '..', 'public', 'apidocs.html');
app.get('/apidocs', (req, res) => {
  res.sendFile(apidocsPath, (err) => {
    if (err) res.status(404).send('API docs not found. Run <code>npm run apidocs</code> first.');
  });
});
