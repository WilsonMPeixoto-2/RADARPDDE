import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from zipfile import ZipFile
from comparar_rendimentos import comparar,centavos,tabela_csv,tabela_xlsx

class CompararRendimentos(unittest.TestCase):
    def setUp(self):
        self.header=['Escola','Mês','Programa','Rendimentos']
        self.row=['04.99.987','2026-11','PDDE Básico','R$ 1.234,56']
        self.ref=dict(escola='04.99.987',competencia='2026-11',programa='Básico',banco_centavos=123456,lancado_centavos=123455,revision=2,memory_key='sintetico',recorded_at='2026-12-01T00:00:00Z',situacao='conferido')
    def run_compare(self,rows=None,memoria=None,campo='banco_centavos'):
        return comparar(rows if rows is not None else [[],self.header,self.row],memoria if memoria is not None else [self.ref],campo)
    def test_coincide(self):
        r,=self.run_compare();self.assertEqual(r['status'],'confere');self.assertEqual(r['linha'],3);self.assertEqual(r['revisao'],2)
    def test_diferenca_centavo(self):
        r,=self.run_compare(campo='lancado_centavos');self.assertEqual(r['delta_centavos'],1);self.assertEqual(r['status'],'divergente')
    def test_null_nao_zero(self):
        r,=self.run_compare(memoria=[dict(self.ref,banco_centavos=None)]);self.assertEqual(r['status'],'sem_valor_comprovado')
    def test_nao_encontrado(self):
        r,=self.run_compare(memoria=[]);self.assertEqual(r['status'],'sem_registro_na_memoria')
    def test_duplicados(self):
        self.assertTrue(all(r['status']=='duplicado_planilha' for r in self.run_compare([self.header,self.row,self.row])))
        r,=self.run_compare(memoria=[self.ref,self.ref]);self.assertEqual(r['status'],'ambiguidade_memoria')
    def test_cabecalho_ambiguo(self):
        with self.assertRaises(ValueError): self.run_compare([self.header,self.header,self.row])
    def test_valor_ambiguo(self):
        for v in ('1.234','1,234','NaN',{'formula_nao_validada':True},'12,345'):
            with self.subTest(v=v), self.assertRaises(ValueError): centavos(v)
    def test_csv(self):
        with TemporaryDirectory() as d:
            p=Path(d)/'teste.csv';p.write_text('Escola;Mês;Programa;Rendimentos\n04.99.987;2026-11;Básico;1.234,56\n',encoding='utf-8')
            r,=self.run_compare(tabela_csv(p));self.assertEqual(r['status'],'confere')
    def test_xlsx_linhas_e_formula(self):
        ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
        with TemporaryDirectory() as d:
            p=Path(d)/'teste.xlsx'
            with ZipFile(p,'w') as z:
                z.writestr('xl/workbook.xml',f'<workbook xmlns="{ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rendimentos" r:id="rId1"/></sheets></workbook>')
                z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
                def cells(n,values):return ''.join(f'<c r="{letter}{n}" t="inlineStr"><is><t>{v}</t></is></c>' for letter,v in zip('ABCD',values))
                z.writestr('xl/worksheets/sheet1.xml',f'<worksheet xmlns="{ns}"><sheetData><row r="3">{cells(3,self.header)}</row><row r="5">{cells(5,self.row[:3])}<c r="D5"><v>1234.56</v></c></row><row r="7">{cells(7,self.row[:3])}<c r="D7"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>')
            rows=tabela_xlsx(p,'Rendimentos')
            r,s=self.run_compare(rows); self.assertEqual(r['linha'],5);self.assertEqual(r['status'],'confere')
            self.assertEqual(s['linha'],7);self.assertEqual(s['status'],'revisar_linha')
if __name__=='__main__': unittest.main()
